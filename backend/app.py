
import os
import json
import re
import urllib.request
import urllib.error

from flask import Flask, jsonify, request
from flask_cors import CORS
from dotenv import load_dotenv
from google import genai
from google.genai import types
from pypdf import PdfReader
from docx import Document
from io import BytesIO


# --------------------------------------------------
# CONFIGURATION
# --------------------------------------------------

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
load_dotenv(os.path.join(BASE_DIR, ".env"))

app = Flask(__name__)
CORS(app)

# Maximum document size: 15 MB
app.config["MAX_CONTENT_LENGTH"] = 15 * 1024 * 1024

api_key = os.getenv("GEMINI_API_KEY")

client = (
    genai.Client(
        api_key=api_key,
        http_options=types.HttpOptions(api_version="v1beta")
    )
    if api_key else None
)


# --------------------------------------------------
# HOME ROUTE
# --------------------------------------------------

@app.route("/")
def home():
    return jsonify({
        "message": "Gen AI Content Transformer Backend is Running!",
        "status": "Success"
    })


# --------------------------------------------------
# HEALTH CHECK
# --------------------------------------------------

@app.route("/health")
def health():
    return jsonify({
        "status": "healthy",
        "application": "Gen AI Content Transformer"
    })


# --------------------------------------------------
# DOCUMENT CONVERTER
# Supports TXT, PDF and DOCX
# --------------------------------------------------

@app.route("/convert-document", methods=["POST"])
def convert_document():

    if "file" not in request.files:
        return jsonify({
            "error": "Please upload a document."
        }), 400

    uploaded_file = request.files["file"]

    if not uploaded_file.filename:
        return jsonify({
            "error": "No file selected."
        }), 400

    filename = uploaded_file.filename
    extension = os.path.splitext(filename)[1].lower()

    supported_formats = [".txt", ".pdf", ".docx"]

    if extension not in supported_formats:
        return jsonify({
            "error": "Unsupported file format. Upload TXT, PDF or DOCX."
        }), 400

    try:
        file_bytes = uploaded_file.read()

        if not file_bytes:
            return jsonify({
                "error": "The uploaded document is empty."
            }), 400

        extracted_text = ""

        # TXT FILE
        if extension == ".txt":
            try:
                extracted_text = file_bytes.decode("utf-8-sig")
            except UnicodeDecodeError:
                extracted_text = file_bytes.decode(
                    "utf-8",
                    errors="replace"
                )

        # PDF FILE
        elif extension == ".pdf":
            pdf_file = BytesIO(file_bytes)
            pdf_reader = PdfReader(pdf_file)

            if pdf_reader.is_encrypted:
                return jsonify({
                    "error": "Password-protected PDFs are not supported."
                }), 400

            pages = []

            for page in pdf_reader.pages:
                page_text = page.extract_text() or ""
                if page_text.strip():
                    pages.append(page_text)

            extracted_text = "\n\n".join(pages)

        # DOCX FILE
        elif extension == ".docx":
            docx_file = BytesIO(file_bytes)
            document = Document(docx_file)

            paragraphs = [
                paragraph.text
                for paragraph in document.paragraphs
                if paragraph.text.strip()
            ]

            extracted_text = "\n\n".join(paragraphs)

            # Also extract text from tables
            for table in document.tables:
                for row in table.rows:
                    row_text = " | ".join(
                        cell.text.strip() for cell in row.cells
                    )
                    if row_text.strip():
                        extracted_text += "\n" + row_text

        extracted_text = extracted_text.strip()

        if not extracted_text:
            return jsonify({
                "error": (
                    "No readable text found. "
                    "The document may contain only scanned images."
                )
            }), 400

        return jsonify({
            "status": "success",
            "filename": filename,
            "file_type": extension.replace(".", "").upper(),
            "extracted_text": extracted_text,
            "character_count": len(extracted_text)
        })

    except Exception:
        app.logger.exception("Document conversion failed")

        return jsonify({
            "error": "Unable to read this document. Please check the file."
        }), 500


# --------------------------------------------------
# AI TEXT CONTENT GENERATION
# --------------------------------------------------

@app.route("/generate", methods=["POST"])
def generate_content():

    if client is None:
        return jsonify({
            "error": "Gemini API key is missing. Check backend environment variables."
        }), 500

    data = request.get_json(silent=True) or {}

    source_content = data.get("content", "")
    content_format = data.get("format", "LinkedIn Post")
    audience = data.get("audience", "General Public")
    tone = data.get("tone", "Professional")

    if not isinstance(source_content, str):
        return jsonify({"error": "Content must be text."}), 400

    source_content = source_content.strip()

    if not source_content:
        return jsonify({"error": "Please enter source content."}), 400

    if content_format == "LinkedIn Post":
        format_instructions = """
        Generate a complete professional LinkedIn post.
        Include an attention-grabbing hook, introduction,
        main content, key points, conclusion, call to action
        and relevant hashtags.
        Create a complete post ready to publish.
        """

    elif content_format == "Twitter / X Post":
        format_instructions = """
        Create an engaging, concise Twitter/X post
        with a strong hook and relevant hashtags.
        """

    elif content_format == "Executive Summary":
        format_instructions = """
        Create a professional executive summary
        with main ideas, key findings and conclusion.
        """

    elif content_format == "Video Script":
        format_instructions = """
        Create a complete video script with opening hook,
        scene descriptions, narration, main content,
        closing message and call to action.
        """

    elif content_format == "Advisory Document":
        format_instructions = """
        Create a structured advisory document with title,
        introduction, recommendations and conclusion.
        """

    elif content_format == "Presentation Slides":
        format_instructions = """
        Create presentation content slide by slide
        with slide titles and concise bullet points.
        """

    elif content_format == "Infographic Content":
        format_instructions = """
        Create infographic-ready content with a title,
        short sections, key facts and important points.
        """

    else:
        format_instructions = f"""
        Create complete content in this format: {content_format}
        """

    prompt = f"""
    You are an expert AI content transformation assistant.

    SOURCE CONTENT:
    {source_content}

    REQUIRED FORMAT:
    {content_format}

    TARGET AUDIENCE:
    {audience}

    TONE:
    {tone}

    INSTRUCTIONS:
    {format_instructions}

    GENERAL RULES:
    1. Preserve original meaning.
    2. Do not invent facts, statistics or dates.
    3. Make output clear and engaging.
    4. Use professional formatting.
    5. Return only final transformed content.
    """

    try:
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt
        )

        generated_text = response.text or ""

        if not generated_text.strip():
            raise ValueError("Gemini returned an empty response.")

        return jsonify({
            "status": "success",
            "generated_content": generated_text
        })

    except Exception:
        app.logger.exception("Gemini content generation failed")

        return jsonify({
            "error": "Content generation failed. Please try again."
        }), 500


# --------------------------------------------------
# AI VISUAL POSTER GENERATION
# --------------------------------------------------

@app.route("/generate-image", methods=["POST"])
def generate_image():

    cloudflare_token = os.getenv("CLOUDFLARE_API_TOKEN")
    cloudflare_account_id = os.getenv("CLOUDFLARE_ACCOUNT_ID")

    if not cloudflare_token or not cloudflare_account_id:
        return jsonify({
            "error": "Cloudflare credentials are missing. Check backend environment variables."
        }), 500

    data = request.get_json(silent=True) or {}

    content = data.get("content") or data.get("prompt", "")

    if not isinstance(content, str):
        return jsonify({"error": "Content must be text."}), 400

    content = content.strip()

    if not content:
        return jsonify({
            "error": "Please provide content for poster generation."
        }), 400

    if client is not None:
        try:
            visual_response = client.models.generate_content(
                model="gemini-2.5-flash",
                contents=f"""
                Read this post and create ONE detailed visual
                image-generation prompt for a professional poster.

                POST:
                {content[:5000]}

                Use meaningful illustrations, visual metaphors,
                modern 3D graphics and attractive colours.

                The image must be a visual poster, not a text document.

                Do not include words, letters, numbers, captions,
                paragraphs, typography, watermarks or logos.

                Return only the visual image prompt.
                """
            )

            visual_prompt = (visual_response.text or "").strip()

            if not visual_prompt:
                raise ValueError("Gemini returned an empty visual prompt.")

        except Exception:
            app.logger.exception("Visual prompt generation failed.")

            visual_prompt = (
                "A professional creative poster visually representing: "
                + content[:500]
            )
    else:
        visual_prompt = (
            "A professional creative poster visually representing: "
            + content[:500]
        )

    final_prompt = f"""
    Create a premium professional social media visual poster.

    VISUAL CONCEPT:
    {visual_prompt}

    ART DIRECTION:
    Modern professional advertising poster.
    High-quality 3D illustration.
    Creative visual storytelling.
    Beautiful lighting and depth.
    Attractive colour harmony.
    Sophisticated composition.
    Clear focal point.

    STRICT RULES:
    NO TEXT, WORDS, LETTERS, NUMBERS, PARAGRAPHS,
    CAPTIONS, TYPOGRAPHY, WATERMARKS OR LOGOS.

    Create original visual artwork that communicates
    the topic through illustrations and graphics alone.
    """

    final_prompt = final_prompt[:2048]

    api_url = (
        f"https://api.cloudflare.com/client/v4/accounts/"
        f"{cloudflare_account_id}/ai/run/"
        f"@cf/black-forest-labs/flux-1-schnell"
    )

    payload = json.dumps({
        "prompt": final_prompt
    }).encode("utf-8")

    api_request = urllib.request.Request(
        api_url,
        data=payload,
        headers={
            "Authorization": f"Bearer {cloudflare_token}",
            "Content-Type": "application/json"
        },
        method="POST"
    )

    try:
        with urllib.request.urlopen(
            api_request,
            timeout=180
        ) as response:

            result = json.loads(
                response.read().decode("utf-8")
            )

        if not result.get("success"):
            return jsonify({
                "error": "Cloudflare image generation was unsuccessful."
            }), 502

        image_base64 = result.get(
            "result", {}
        ).get("image")

        if not image_base64:
            raise ValueError("Cloudflare returned no image data.")

        return jsonify({
            "status": "success",
            "image_data": image_base64,
            "mime_type": "image/jpeg"
        })

    except urllib.error.HTTPError as error:
        error_details = error.read().decode(
            "utf-8",
            errors="replace"
        )

        app.logger.error(
            "Cloudflare image API error %s: %s",
            error.code,
            error_details
        )

        return jsonify({
            "error": (
                f"Cloudflare image generation failed "
                f"(HTTP {error.code}). Check backend terminal."
            )
        }), 502

    except Exception:
        app.logger.exception("Image generation failed")

        return jsonify({
            "error": "Image generation failed. Check Cloudflare API configuration."
        }), 500


# --------------------------------------------------
# TRUSTTRANSFORM AI - CONTENT VERIFICATION
# --------------------------------------------------

@app.route("/verify", methods=["POST"])
def verify_content():

    if client is None:
        return jsonify({
            "error": "Gemini API key is missing. Check backend environment variables."
        }), 500

    data = request.get_json(silent=True) or {}

    source_content = data.get("source_content", "")
    generated_content = data.get("generated_content", "")

    if not isinstance(source_content, str) or not isinstance(generated_content, str):
        return jsonify({
            "error": "Source content and generated content must be text."
        }), 400

    source_content = source_content.strip()
    generated_content = generated_content.strip()

    if not source_content or not generated_content:
        return jsonify({
            "error": "Both original source and generated content are required."
        }), 400

    prompt = f"""
    You are TrustTransform AI, an expert content consistency
    verification assistant.

    Compare the ORIGINAL SOURCE and GENERATED CONTENT carefully.

    ORIGINAL SOURCE:
    {source_content}

    GENERATED CONTENT:
    {generated_content}

    Return a JSON object with exactly these fields:

    {{
        "fidelity_score": 85,
        "fact_consistency": "Explain supported and unsupported claims.",
        "missing_information": "Identify important missing details.",
        "meaning_preservation": "Explain whether the original meaning is preserved.",
        "improvement_suggestions": "Give specific improvement suggestions."
    }}

    SCORING RULES:
    1. fidelity_score must be an integer between 0 and 100.
    2. Score how accurately the generated content preserves the source.
    3. Penalize unsupported facts and changed meaning.
    4. Do not reward invented claims.
    5. 80-100 means High Fidelity.
    6. 50-79 means Moderate Fidelity.
    7. Below 50 means Low Fidelity.
    8. Return JSON only.
    """

    try:
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json"
            )
        )

        response_text = response.text or ""

        if not response_text.strip():
            raise ValueError("Gemini returned an empty verification response.")

        cleaned_text = response_text.strip()
        cleaned_text = re.sub(r"^```(?:json)?\s*", "", cleaned_text)
        cleaned_text = re.sub(r"\s*```$", "", cleaned_text)

        result = json.loads(cleaned_text)

        score = int(result.get("fidelity_score", -1))

        if not 0 <= score <= 100:
            raise ValueError("Fidelity score must be between 0 and 100.")

        if score >= 80:
            score_label = "High Fidelity"
        elif score >= 50:
            score_label = "Moderate Fidelity"
        else:
            score_label = "Low Fidelity"

        verification_report = {
            "fact_consistency": str(
                result.get("fact_consistency", "Not available")
            ),
            "missing_information": str(
                result.get("missing_information", "Not available")
            ),
            "meaning_preservation": str(
                result.get("meaning_preservation", "Not available")
            ),
            "improvement_suggestions": str(
                result.get("improvement_suggestions", "Not available")
            )
        }

        return jsonify({
            "status": "success",
            "verification_report": verification_report,
            "fidelity_score": score,
            "score_label": score_label
        })

    except Exception:
        app.logger.exception("TrustTransform verification failed")

        return jsonify({
            "error": "Verification failed. Please try again."
        }), 500


# --------------------------------------------------
# FILE SIZE ERROR HANDLER
# --------------------------------------------------

@app.errorhandler(413)
def file_too_large(error):
    return jsonify({
        "error": "File is too large. Maximum allowed size is 15 MB."
    }), 413


# --------------------------------------------------
# RUN APPLICATION - RENDER DEPLOYMENT
# --------------------------------------------------

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))

    app.run(
        host="0.0.0.0",
        port=port,
        debug=False
    )
