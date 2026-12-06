
import { useState, useEffect } from "react";
import { logoutUser } from "./authService";
import {
  saveGeneration,
  getGenerationHistory,
  deleteGeneration,
} from "./historyService";
import {
  getProjects,
  createProject,
  updateProject,
  deleteProject,
} from "./projectsService";
import { supabase } from "./supabaseClient";
import "./App.css";
const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://127.0.0.1:5000"
).replace(/\/+$/, "");

function App() {
  const [content, setContent] = useState("");
  const [selectedFormat, setSelectedFormat] = useState("LinkedIn Post");
  const [audience, setAudience] = useState("Professionals");
  const [tone, setTone] = useState("Professional");

  const [generatedContent, setGeneratedContent] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState("");

  // Multiple AI poster generation
  const [generatedImage, setGeneratedImage] = useState("");
  const [generatedImages, setGeneratedImages] = useState([]);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [imageError, setImageError] = useState("");

  // History
  const [isSavingHistory, setIsSavingHistory] = useState(false);
  const [historyMessage, setHistoryMessage] = useState("");
  const [history, setHistory] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const [selectedHistory, setSelectedHistory] = useState(null);

  // Projects
  const [projects, setProjects] = useState([]);
  const [showProjects, setShowProjects] = useState(false);
  const [isLoadingProjects, setIsLoadingProjects] = useState(false);
  const [projectError, setProjectError] = useState("");
  const [projectMessage, setProjectMessage] = useState("");
  const [selectedProject, setSelectedProject] = useState(null);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [activePage, setActivePage] = useState("generator");
  const [projectName, setProjectName] = useState("");
  const [projectDescription, setProjectDescription] = useState("");
  const [editingProject, setEditingProject] = useState(null);
  const [isSavingProject, setIsSavingProject] = useState(false);

  // TrustTransform AI
  const [verificationReport, setVerificationReport] = useState(null);
  const [fidelityScore, setFidelityScore] = useState(null);
  const [scoreLabel, setScoreLabel] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationError, setVerificationError] = useState("");

  // Document Converter
  const [isConvertingDocument, setIsConvertingDocument] = useState(false);
  const [documentError, setDocumentError] = useState("");
  const [documentSuccess, setDocumentSuccess] = useState("");
  const [extractedText, setExtractedText] = useState("");
  const [documentFilename, setDocumentFilename] = useState("");
  const [documentCharacterCount, setDocumentCharacterCount] = useState(0);

  const formats = [
    "LinkedIn Post",
    "Twitter / X Post",
    "Executive Summary",
    "Video Script",
    "Advisory Document",
    "Presentation Slides",
    "Infographic Content",
  ];

  const imageFormats = [
    "LinkedIn Post",
    "Twitter / X Post",
    "Infographic Content",
  ];

  // Navigation
  function handleNavigate(page) {
    setActivePage(page);
    setShowHistory(false);
    setShowProjects(false);
    setSelectedHistory(null);
    setSelectedProject(null);
    setProjectMessage("");
  }

  async function handleLogout() {
    try {
      await logoutUser();
    } catch (error) {
      alert("Logout failed: " + error.message);
    }
  }

  function handleShowDashboard() {
    handleNavigate("generator");
  }

  useEffect(() => {
    loadProjects();
  }, []);

  async function loadProjects() {
    setIsLoadingProjects(true);
    setProjectError("");

    try {
      const records = await getProjects();
      setProjects(records || []);
    } catch (err) {
      console.error("Projects loading error:", err);
      setProjectError(err.message || "Unable to load projects.");
    } finally {
      setIsLoadingProjects(false);
    }
  }

  // History page
  async function handleShowHistory() {
    setShowHistory(true);
    setShowProjects(false);
    setSelectedHistory(null);
    setSelectedProject(null);
    setIsLoadingHistory(true);
    setHistoryError("");

    try {
      const records = await getGenerationHistory();
      setHistory(records || []);
    } catch (err) {
      console.error("History loading error:", err);
      setHistoryError(err.message || "Unable to load history.");
    } finally {
      setIsLoadingHistory(false);
    }
  }

  // Projects page
  async function handleShowProjects() {
    setShowProjects(true);
    setShowHistory(false);
    setSelectedProject(null);
    setSelectedHistory(null);
    setProjectMessage("");
    setEditingProject(null);
    setProjectName("");
    setProjectDescription("");

    await loadProjects();
  }

  async function handleSaveProject(e) {
    e.preventDefault();

    if (!projectName.trim()) {
      setProjectError("Please enter a project name.");
      return;
    }

    setIsSavingProject(true);
    setProjectError("");
    setProjectMessage("");

    try {
      if (editingProject) {
        await updateProject(
          editingProject.id,
          projectName.trim(),
          projectDescription.trim()
        );
        setProjectMessage("Project updated successfully!");
      } else {
        await createProject(
          projectName.trim(),
          projectDescription.trim()
        );
        setProjectMessage("Project created successfully!");
      }

      setProjectName("");
      setProjectDescription("");
      setEditingProject(null);
      await loadProjects();
    } catch (err) {
      setProjectError(err.message || "Unable to save project.");
    } finally {
      setIsSavingProject(false);
    }
  }

  function handleEditProject(project) {
    setEditingProject(project);
    setProjectName(project.name);
    setProjectDescription(project.description || "");
    setProjectError("");
    setProjectMessage("");
    setSelectedProject(null);
  }

  function handleCancelProjectEdit() {
    setEditingProject(null);
    setProjectName("");
    setProjectDescription("");
    setProjectError("");
  }

  async function handleDeleteProject(id) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this project? Its saved generations will remain in History but will no longer belong to this project."
    );

    if (!confirmed) return;

    try {
      await deleteProject(id);

      setProjects((previous) =>
        previous.filter((project) => project.id !== id)
      );

      if (selectedProject?.id === id) setSelectedProject(null);
      if (selectedProjectId === id) setSelectedProjectId("");

      setProjectMessage("Project deleted successfully!");
    } catch (err) {
      alert("Unable to delete project: " + err.message);
    }
  }

  async function handleViewProject(project) {
    setSelectedProject(project);
    setProjectError("");
    setIsLoadingHistory(true);

    try {
      const records = await getGenerationHistory();
      setHistory(records || []);
    } catch (err) {
      setProjectError(err.message || "Unable to load project content.");
    } finally {
      setIsLoadingHistory(false);
    }
  }

  async function handleDeleteHistory(id) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this history record?"
    );

    if (!confirmed) return;

    try {
      await deleteGeneration(id);

      setHistory((previous) =>
        previous.filter((item) => item.id !== id)
      );

      if (selectedHistory?.id === id) setSelectedHistory(null);
    } catch (err) {
      alert("Unable to delete history: " + err.message);
    }
  }

  // Document upload and extraction
  async function handleDocumentUpload(e, useInGenerator = false) {
    const file = e.target.files?.[0];
    if (!file) return;

    setDocumentError("");
    setDocumentSuccess("");
    setExtractedText("");
    setDocumentFilename("");
    setDocumentCharacterCount(0);

    const allowedExtensions = [".txt", ".pdf", ".docx"];
    const extension = file.name
      .substring(file.name.lastIndexOf("."))
      .toLowerCase();

    if (!allowedExtensions.includes(extension)) {
      setDocumentError("Please upload only TXT, PDF or DOCX files.");
      e.target.value = "";
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      setDocumentError("File size must be less than 15 MB.");
      e.target.value = "";
      return;
    }

    setIsConvertingDocument(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch(
        `${API_BASE_URL}/convert-document`,
        {
          method: "POST",
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Document conversion failed.");
      }

      const text = data.extracted_text || "";

      if (!text.trim()) {
        throw new Error("No readable text was found in this document.");
      }

      setExtractedText(text);
      setDocumentFilename(data.filename || file.name);
      setDocumentCharacterCount(data.character_count ?? text.length);
      setDocumentSuccess("Document converted successfully!");

      if (useInGenerator) {
        setContent(text);
        setError("");
        setGeneratedContent("");
        setGeneratedImage("");
        setGeneratedImages([]);
        setImageError("");
        setDocumentSuccess("Document text added to Content Generator!");
      }
    } catch (err) {
      setDocumentError(err.message || "Unable to convert document.");
    } finally {
      setIsConvertingDocument(false);
      e.target.value = "";
    }
  }

  // Copy extracted text
  async function handleCopyExtractedText() {
    try {
      await navigator.clipboard.writeText(extractedText);
      alert("Extracted text copied successfully!");
    } catch {
      alert("Unable to copy extracted text.");
    }
  }

  // Download extracted text
  function handleDownloadExtractedText() {
    if (!extractedText.trim()) {
      alert("No extracted text available to download.");
      return;
    }

    const blob = new Blob([extractedText], {
      type: "text/plain;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    const filename = documentFilename
      ? documentFilename.replace(/\.[^/.]+$/, "")
      : "GenTransform-Extracted-Text";

    link.href = url;
    link.download = `${filename}-extracted.txt`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function handleUseExtractedText() {
    if (!extractedText.trim()) return;

    setContent(extractedText);
    setError("");
    setGeneratedContent("");
    setGeneratedImage("");
    setGeneratedImages([]);
    setImageError("");
    handleNavigate("generator");
  }

  function handleClearDocument() {
    setExtractedText("");
    setDocumentFilename("");
    setDocumentCharacterCount(0);
    setDocumentError("");
    setDocumentSuccess("");
  }

  // Generate content and three posters
  async function handleGenerate() {
    if (!content.trim()) {
      setError("Please enter source content first.");
      return;
    }

    setIsGenerating(true);
    setError("");
    setGeneratedContent("");
    setGeneratedImage("");
    setGeneratedImages([]);
    setImageError("");
    setHistoryMessage("");
    setVerificationReport(null);
    setFidelityScore(null);
    setScoreLabel("");
    setVerificationError("");

    try {
      const response = await fetch(`${API_BASE_URL}/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content,
          format: selectedFormat,
          audience,
          tone,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Content generation failed.");
      }

      const result = data.generated_content || "";

      if (!result.trim()) {
        throw new Error("No generated content received.");
      }

      setGeneratedContent(result);

      let imageUrls = [];

      if (imageFormats.includes(selectedFormat)) {
        setIsGeneratingImage(true);
        setImageError("");

        const posterResults = await Promise.allSettled([
          handleGenerateImage(result, 1),
          handleGenerateImage(result, 2),
          handleGenerateImage(result, 3),
        ]);

        imageUrls = posterResults
          .filter((item) => item.status === "fulfilled" && item.value)
          .map((item) => item.value);

        setGeneratedImages(imageUrls);
        setGeneratedImage(imageUrls[0] || "");

        if (imageUrls.length === 0) {
          setImageError(
            "Unable to generate posters. Please check your image service and try again."
          );
        } else if (imageUrls.length < 3) {
          setImageError(
            `Generated ${imageUrls.length} out of 3 posters. You can still download the available designs.`
          );
        }

        setIsGeneratingImage(false);
      }

      setIsSavingHistory(true);

      try {
        const savedRecord = await saveGeneration({
          sourceContent: content,
          generatedContent: result,
          contentFormat: selectedFormat,
          audience,
          tone,
          imageUrl: imageUrls[0] || null,
        });

        if (selectedProjectId && savedRecord?.id) {
          const { error: projectLinkError } = await supabase
            .from("generation_history")
            .update({ project_id: selectedProjectId })
            .eq("id", savedRecord.id);

          if (projectLinkError) throw projectLinkError;

          setHistoryMessage(
            "Content generated and saved to your selected project!"
          );
        } else {
          setHistoryMessage(
            "Generated content successfully saved to your history."
          );
        }
      } catch (historyError) {
        console.error("History saving error:", historyError);
        setHistoryMessage(
          "Content generated, but saving or project assignment failed: " +
          historyError.message
        );
      } finally {
        setIsSavingHistory(false);
      }
    } catch (err) {
      setError(err.message || "Unable to connect to the backend.");
    } finally {
      setIsGenerating(false);
      setIsGeneratingImage(false);
    }
  }

  // Generate one poster design
  async function handleGenerateImage(postContent, designNumber) {
    const designStyles = {
      1: `
        Design style: Modern premium corporate poster.
        Use a polished professional layout, strong visual hierarchy,
        elegant colors and realistic relevant illustrations.
      `,
      2: `
        Design style: Creative colorful social media poster.
        Use bold visual elements, attractive composition,
        vibrant but balanced colors and eye-catching illustrations.
      `,
      3: `
        Design style: Minimal editorial infographic poster.
        Use clean sections, simple icons, spacious composition,
        subtle colors and a modern editorial design.
      `,
    };

    try {
      const imagePrompt = `
        Create a complete, professional, visually attractive poster
        about the following topic.

        Original topic:
        ${content}

        Generated content:
        ${postContent}

        Target audience: ${audience}
        Tone: ${tone}
        Content format: ${selectedFormat}

        ${designStyles[designNumber]}

        IMPORTANT REQUIREMENTS:
        - Create an actual designed poster, not a plain text image.
        - Use meaningful illustrations, visual storytelling and graphics.
        - Make the poster directly related to the original topic.
        - Use a professional, balanced composition.
        - Include only short, useful text if needed.
        - Avoid paragraphs of text and unnecessary decorations.
        - Make this design visually different from the other designs.
        - Do not create a screenshot or a document page.
      `;

      const response = await fetch(
        `${API_BASE_URL}/generate-image`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt: imagePrompt }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Image generation failed.");
      }

      if (!data.image_data) {
        throw new Error("No image received from the AI service.");
      }

      return `data:${data.mime_type || "image/png"};base64,${data.image_data}`;
    } catch (err) {
      console.error(`Poster ${designNumber} generation failed:`, err);
      return null;
    }
  }

  // Copy generated content
  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(generatedContent);
      alert("Content copied successfully!");
    } catch {
      alert("Unable to copy content.");
    }
  }

  // Download generated content as TXT
  function handleDownloadGeneratedContent() {
    if (!generatedContent.trim()) {
      alert("No generated content available to download.");
      return;
    }

    const blob = new Blob([generatedContent], {
      type: "text/plain;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    const safeFormat = selectedFormat.replace(/[^a-z0-9]/gi, "-");

    link.href = url;
    link.download = `GenTransform-${safeFormat}.txt`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function handleCopyHistory(text) {
    try {
      await navigator.clipboard.writeText(text);
      alert("Content copied successfully!");
    } catch {
      alert("Unable to copy content.");
    }
  }

  // Download an individual poster
  function handleDownloadImage(image, designNumber) {
    if (!image) return;

    const link = document.createElement("a");
    link.href = image;
    link.download = `GenTransform-AI-Poster-Design-${designNumber}.png`;

    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  // TrustTransform verification
  async function handleVerify() {
    if (!content.trim() || !generatedContent.trim()) {
      setVerificationError(
        "Please generate content before starting verification."
      );
      return;
    }

    setIsVerifying(true);
    setVerificationError("");
    setVerificationReport(null);
    setFidelityScore(null);
    setScoreLabel("");

    try {
      const response = await fetch(`${API_BASE_URL}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source_content: content,
          generated_content: generatedContent,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Verification failed.");
      }

      const report = data.verification_report;

      if (
        !report ||
        typeof report !== "object" ||
        typeof data.fidelity_score !== "number"
      ) {
        throw new Error("Invalid verification response. Please try again.");
      }

      setVerificationReport(report);
      setFidelityScore(data.fidelity_score);
      setScoreLabel(data.score_label || "Source Fidelity");
    } catch (err) {
      setVerificationError(
        err.message || "Unable to connect to the verification service."
      );
    } finally {
      setIsVerifying(false);
    }
  }

  const scoreColor =
    fidelityScore >= 80
      ? "#16a34a"
      : fidelityScore >= 50
        ? "#d97706"
        : "#dc2626";

  function formatDate(date) {
    return new Date(date).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <h2 className="logo">GenTransform</h2>
        <p className="tagline">AI Content Studio</p>

        <nav>
          <p className="nav-heading">WORKSPACE</p>

          <button
            type="button"
            onClick={handleShowDashboard}
            className={
              !showHistory && !showProjects && activePage === "generator"
                ? "active"
                : ""
            }
            style={navButtonStyle}
          >
            ✦ Dashboard
          </button>

          <button
            type="button"
            onClick={handleShowHistory}
            className={showHistory ? "active" : ""}
            style={navButtonStyle}
          >
            ◷ History
          </button>

          <button
            type="button"
            onClick={handleShowProjects}
            className={showProjects ? "active" : ""}
            style={navButtonStyle}
          >
            ▤ My Projects
          </button>

          <p className="nav-heading">AI INTELLIGENCE</p>

          <button
            type="button"
            style={navButtonStyle}
            className={
              activePage === "generator" && !showHistory && !showProjects
                ? "active"
                : ""
            }
            onClick={() => handleNavigate("generator")}
          >
            ✧ Content Generator
          </button>

          <button
            type="button"
            style={navButtonStyle}
            className={
              activePage === "trust" && !showHistory && !showProjects
                ? "active"
                : ""
            }
            onClick={() => handleNavigate("trust")}
          >
            ◈ TrustTransform AI
          </button>

          <button
            type="button"
            style={navButtonStyle}
            className={
              activePage === "converter" && !showHistory && !showProjects
                ? "active"
                : ""
            }
            onClick={() => handleNavigate("converter")}
          >
            ▣ Document Converter
          </button>

          <button
            type="button"
            style={navButtonStyle}
            className={
              activePage === "settings" && !showHistory && !showProjects
                ? "active"
                : ""
            }
            onClick={() => handleNavigate("settings")}
          >
            ⚙ Settings
          </button>
        </nav>

        <div className="sidebar-bottom">
          <div className="profile-icon">U</div>
          <div>
            <strong>Project User</strong>
            <p>GenTransform Studio</p>

            <button
              onClick={handleLogout}
              style={{
                marginTop: "10px",
                padding: "7px 14px",
                borderRadius: "6px",
                border: "1px solid #64748b",
                cursor: "pointer",
              }}
            >
              Logout
            </button>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <span>
            Workspace /{" "}
            {showHistory
              ? "History"
              : showProjects
                ? "My Projects"
                : activePage === "generator"
                  ? "Content Generator"
                  : activePage === "trust"
                    ? "TrustTransform AI"
                    : activePage === "converter"
                      ? "Document Converter"
                      : "Settings"}
          </span>

          <span className="status">● System Active</span>
        </header>

        {/* HISTORY PAGE */}
        {showHistory && (
          <section style={{ padding: "20px 0" }}>
            <p className="eyebrow">YOUR SAVED CONTENT</p>
            <h1>Generation History</h1>
            <p className="description">
              View and manage your previously generated AI content.
            </p>

            <div style={historyHeaderStyle}>
              <strong>
                {history.length} saved generation
                {history.length !== 1 ? "s" : ""}
              </strong>

              <button
                className="generate-button"
                onClick={handleShowHistory}
                disabled={isLoadingHistory}
              >
                {isLoadingHistory ? "Refreshing..." : "↻ Refresh History"}
              </button>
            </div>

            {isLoadingHistory && (
              <div className="empty-output">
                <h3>Loading your history...</h3>
              </div>
            )}

            {historyError && (
              <div className="empty-output">
                <h3>Unable to load history</h3>
                <p>{historyError}</p>
                <button className="generate-button" onClick={handleShowHistory}>
                  Try Again
                </button>
              </div>
            )}

            {!isLoadingHistory && !historyError && history.length === 0 && (
              <div className="empty-output">
                <div className="output-icon">◷</div>
                <h3>No generation history yet</h3>
                <p>
                  Your generated content will appear here after it is
                  saved successfully.
                </p>
                <button className="generate-button" onClick={handleShowDashboard}>
                  Go to Dashboard
                </button>
              </div>
            )}

            {!isLoadingHistory &&
              !historyError &&
              history.map((item) => (
                <div key={item.id} className="empty-output" style={historyCardStyle}>
                  <div style={historyHeaderStyle}>
                    <div>
                      <h3>{item.content_format || "Generated Content"}</h3>
                      <p style={{ color: "#64748b", fontSize: "13px" }}>
                        {formatDate(item.created_at)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeleteHistory(item.id)}
                      style={deleteButtonStyle}
                    >
                      Delete
                    </button>
                  </div>

                  <div style={metadataStyle}>
                    <span>Audience: {item.audience || "N/A"}</span>
                    <span>Tone: {item.tone || "N/A"}</span>
                    <span>
                      Project:{" "}
                      {projects.find((p) => p.id === item.project_id)?.name ||
                        "Unassigned"}
                    </span>
                  </div>

                  <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
                    {item.generated_content?.length > 250
                      ? item.generated_content.slice(0, 250) + "..."
                      : item.generated_content}
                  </p>

                  <div style={actionRowStyle}>
                    <button
                      className="generate-button"
                      onClick={() => setSelectedHistory(item)}
                    >
                      View Full Content
                    </button>

                    <button
                      className="generate-button"
                      onClick={() => handleCopyHistory(item.generated_content)}
                    >
                      Copy Content
                    </button>
                  </div>
                </div>
              ))}

            {selectedHistory && (
              <div className="empty-output" style={{ textAlign: "left" }}>
                <h2>Saved Content Details</h2>
                <p><strong>Format:</strong> {selectedHistory.content_format}</p>
                <p><strong>Audience:</strong> {selectedHistory.audience}</p>
                <p><strong>Tone:</strong> {selectedHistory.tone}</p>
                <p><strong>Date:</strong> {formatDate(selectedHistory.created_at)}</p>

                <h3>Original Content</h3>
                <p style={{ whiteSpace: "pre-wrap" }}>
                  {selectedHistory.source_content}
                </p>

                <h3>Generated Content</h3>
                <p style={{ whiteSpace: "pre-wrap" }}>
                  {selectedHistory.generated_content}
                </p>

                <button
                  className="generate-button"
                  onClick={() => handleCopyHistory(selectedHistory.generated_content)}
                >
                  Copy Generated Content
                </button>

                <button
                  onClick={() => setSelectedHistory(null)}
                  style={{ marginLeft: "10px", padding: "10px 15px" }}
                >
                  Close
                </button>
              </div>
            )}
          </section>
        )}

        {/* MY PROJECTS PAGE */}
        {showProjects && (
          <section style={{ padding: "20px 0" }}>
            <p className="eyebrow">ORGANIZE YOUR WORKSPACE</p>
            <h1>My Projects</h1>
            <p className="description">
              Create projects and organize your AI-generated content.
            </p>

            <div className="empty-output" style={projectCardStyle}>
              <h2>{editingProject ? "Edit Project" : "Create New Project"}</h2>

              <form onSubmit={handleSaveProject}>
                <label htmlFor="projectName" style={formLabelStyle}>
                  Project Name
                </label>

                <input
                  id="projectName"
                  type="text"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  placeholder="Enter project name"
                  maxLength={100}
                  required
                  style={projectInputStyle}
                />

                <label htmlFor="projectDescription" style={formLabelStyle}>
                  Project Description
                </label>

                <textarea
                  id="projectDescription"
                  value={projectDescription}
                  onChange={(e) => setProjectDescription(e.target.value)}
                  placeholder="Describe your project..."
                  rows="3"
                  style={{ ...projectInputStyle, resize: "vertical" }}
                />

                <div style={actionRowStyle}>
                  <button type="submit" className="generate-button" disabled={isSavingProject}>
                    {isSavingProject
                      ? "Saving..."
                      : editingProject
                        ? "Update Project"
                        : "+ Create Project"}
                  </button>

                  {editingProject && (
                    <button
                      type="button"
                      onClick={handleCancelProjectEdit}
                      style={{ padding: "10px 15px", cursor: "pointer" }}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>

              {projectError && <p style={errorMessageStyle}>{projectError}</p>}
              {projectMessage && <p style={successMessageStyle}>{projectMessage}</p>}
            </div>

            <div style={historyHeaderStyle}>
              <h2>Your Projects ({projects.length})</h2>
              <button className="generate-button" onClick={loadProjects} disabled={isLoadingProjects}>
                {isLoadingProjects ? "Loading..." : "↻ Refresh"}
              </button>
            </div>

            {projectError && <div className="empty-output"><p>{projectError}</p></div>}

            {isLoadingProjects && (
              <div className="empty-output"><h3>Loading projects...</h3></div>
            )}

            {!isLoadingProjects && projects.length === 0 && (
              <div className="empty-output">
                <div className="output-icon">▤</div>
                <h3>No projects created yet</h3>
                <p>Create your first project using the form above.</p>
              </div>
            )}

            {!isLoadingProjects &&
              projects.map((project) => (
                <div key={project.id} className="empty-output" style={historyCardStyle}>
                  <h3>▤ {project.name}</h3>
                  <p style={{ whiteSpace: "pre-wrap" }}>
                    {project.description || "No description provided."}
                  </p>
                  <p style={{ color: "#64748b", fontSize: "13px" }}>
                    Created: {formatDate(project.created_at)}
                  </p>

                  <div style={actionRowStyle}>
                    <button className="generate-button" onClick={() => handleViewProject(project)}>
                      View Project
                    </button>

                    <button onClick={() => handleEditProject(project)} style={plainButtonStyle}>
                      Rename / Edit
                    </button>

                    <button onClick={() => handleDeleteProject(project.id)} style={deleteButtonStyle}>
                      Delete
                    </button>
                  </div>
                </div>
              ))}

            {selectedProject && (
              <div className="empty-output" style={projectDetailsStyle}>
                <button onClick={() => setSelectedProject(null)} style={closeButtonStyle}>
                  Close
                </button>

                <p className="eyebrow">PROJECT DETAILS</p>
                <h2>{selectedProject.name}</h2>
                <p>{selectedProject.description || "No description."}</p>

                <h3 style={{ marginTop: "25px" }}>Saved Generations</h3>

                {isLoadingHistory && <p>Loading project content...</p>}

                {!isLoadingHistory &&
                  history.filter((item) => item.project_id === selectedProject.id).length === 0 && (
                    <p>
                      No generated content assigned to this project yet.
                      Select this project in the Dashboard before generating
                      new content.
                    </p>
                  )}

                {!isLoadingHistory &&
                  history
                    .filter((item) => item.project_id === selectedProject.id)
                    .map((item) => (
                      <div key={item.id} style={projectGenerationStyle}>
                        <h3>{item.content_format}</h3>
                        <p style={{ color: "#64748b", fontSize: "13px" }}>
                          {formatDate(item.created_at)}
                        </p>
                        <p style={{ whiteSpace: "pre-wrap" }}>
                          {item.generated_content?.slice(0, 250)}
                          {item.generated_content?.length > 250 ? "..." : ""}
                        </p>

                        <div style={actionRowStyle}>
                          <button className="generate-button" onClick={() => setSelectedHistory(item)}>
                            View Full Content
                          </button>
                          <button className="generate-button" onClick={() => handleCopyHistory(item.generated_content)}>
                            Copy
                          </button>
                        </div>
                      </div>
                    ))}

                {selectedHistory && (
                  <div style={projectGenerationStyle}>
                    <h3>Generated Content</h3>
                    <p style={{ whiteSpace: "pre-wrap" }}>
                      {selectedHistory.generated_content}
                    </p>
                    <button className="generate-button" onClick={() => handleCopyHistory(selectedHistory.generated_content)}>
                      Copy Content
                    </button>
                    <button onClick={() => setSelectedHistory(null)} style={{ marginLeft: "10px", padding: "10px" }}>
                      Close
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {/* CONTENT GENERATOR PAGE */}
        {!showHistory && !showProjects && activePage === "generator" && (
          <>
            <section className="welcome">
              <p className="eyebrow">INTELLIGENT CONTENT AUTOMATION</p>
              <h1>Transform your content with AI.</h1>
              <p>
                One source. Multiple formats. Intelligent verification.
                Create content while preserving the original meaning.
              </p>
            </section>

            <section className="workspace">
              <div className="input-panel">
                <h2>Source Content</h2>
                <p className="description">
                  Paste your text or upload a document to get started.
                </p>

                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Paste your article, report, research paper or source content here..."
                />

                <div className="input-footer">
                  <span>{content.length} characters</span>

                  <label className="upload-button">
                    + Upload Document
                    <input
                      type="file"
                      accept=".txt,.pdf,.docx"
                      hidden
                      disabled={isConvertingDocument}
                      onChange={(e) => handleDocumentUpload(e, true)}
                    />
                  </label>
                </div>

                {isConvertingDocument && <p style={{ marginTop: "10px" }}>Extracting document text...</p>}
                {documentError && <p style={errorMessageStyle}>{documentError}</p>}
                {documentSuccess && <p style={successMessageStyle}>{documentSuccess}</p>}
              </div>

              <div className="format-panel">
                <h2>Choose Transformation</h2>
                <p className="description">Select your desired content format.</p>

                <div className="format-list">
                  {formats.map((format) => (
                    <button
                      key={format}
                      className={selectedFormat === format ? "format-option selected" : "format-option"}
                      onClick={() => setSelectedFormat(format)}
                    >
                      <span>{format}</span>
                      <span>{selectedFormat === format ? "●" : "○"}</span>
                    </button>
                  ))}
                </div>
              </div>
            </section>

            <section className="intelligence-panel">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">PERSONALIZED AI</p>
                  <h2>Smart Content Intelligence</h2>
                  <p className="description">
                    Customize your content before AI transformation.
                  </p>
                </div>
                <span className="ai-label">✦ AI CUSTOMIZATION</span>
              </div>

              <div className="customization-grid">
                <div>
                  <label htmlFor="audience">Target Audience</label>
                  <select id="audience" value={audience} onChange={(e) => setAudience(e.target.value)}>
                    <option>Professionals</option>
                    <option>Students</option>
                    <option>Business Leaders</option>
                    <option>Researchers</option>
                    <option>General Public</option>
                    <option>Farmers</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="tone">Content Tone</label>
                  <select id="tone" value={tone} onChange={(e) => setTone(e.target.value)}>
                    <option>Professional</option>
                    <option>Creative</option>
                    <option>Educational</option>
                    <option>Persuasive</option>
                    <option>Friendly</option>
                    <option>Formal</option>
                  </select>
                </div>
              </div>

              <div style={{ marginTop: "20px" }}>
                <label htmlFor="projectSelect">Save Generation Under Project (Optional)</label>

                <select
                  id="projectSelect"
                  value={selectedProjectId}
                  onChange={(e) => setSelectedProjectId(e.target.value)}
                  style={projectInputStyle}
                >
                  <option value="">No project - Save to History only</option>
                  {projects.map((project) => (
                    <option key={project.id} value={project.id}>{project.name}</option>
                  ))}
                </select>

                <p style={{ fontSize: "12px", color: "#64748b" }}>
                  You can manage your projects from My Projects in the sidebar.
                </p>
              </div>

              <div className="selection-summary">
                <span>Selected format: <strong>{selectedFormat}</strong></span>
                <span>Audience: <strong>{audience}</strong></span>
                <span>Tone: <strong>{tone}</strong></span>
              </div>

              <button className="generate-button" onClick={handleGenerate} disabled={isGenerating}>
                {isGenerating
                  ? "Generating content and posters..."
                  : "✦ Generate Intelligent Content"}
              </button>

              {isSavingHistory && <p style={{ marginTop: "12px" }}>Saving generated content to database...</p>}

              {historyMessage && (
                <p style={{
                  marginTop: "12px",
                  color: historyMessage.includes("successfully") || historyMessage.includes("selected project")
                    ? "#16a34a"
                    : "#dc2626",
                }}>
                  {historyMessage}
                </p>
              )}
            </section>

            {/* GENERATED OUTPUT */}
            <section className="output-panel">
              <h2>Generated Output</h2>
              <p className="description">
                Your AI-transformed content and media will appear here.
              </p>

              {isGenerating && (
                <div className="empty-output">
                  <h3>Gemini AI is generating your content...</h3>
                  <p>Please wait a moment.</p>
                </div>
              )}

              {error && (
                <div className="empty-output">
                  <h3>Generation Error</h3>
                  <p>{error}</p>
                </div>
              )}

              {generatedContent && (
                <div className="empty-output">
                  <h3>Your AI-Generated {selectedFormat}</h3>
                  <p style={{ whiteSpace: "pre-wrap", textAlign: "left" }}>
                    {generatedContent}
                  </p>

                  <div style={actionRowStyle}>
                    <button className="generate-button" onClick={handleCopy}>
                      Copy Generated Content
                    </button>

                    <button className="generate-button" onClick={handleDownloadGeneratedContent}>
                      ↓ Download Generated Content (.txt)
                    </button>
                  </div>
                </div>
              )}

              {imageFormats.includes(selectedFormat) && generatedContent && (
                <div className="empty-output" style={{ marginTop: "20px" }}>
                  <h3>AI-Generated Poster Designs</h3>
                  <p className="description">
                    Three different visual designs based on your source topic.
                  </p>

                  {isGeneratingImage && (
                    <div style={{ padding: "20px" }}>
                      <h3>Creating your 3 AI poster designs...</h3>
                      <p>This may take a little longer. Please wait.</p>
                    </div>
                  )}

                  {imageError && (
                    <p style={errorMessageStyle}>{imageError}</p>
                  )}

                  {generatedImages.length > 0 && (
                    <div style={posterGridStyle}>
                      {generatedImages.map((image, index) => (
                        <div key={index} style={posterCardStyle}>
                          <h3>Poster Design {index + 1}</h3>

                          <img
                            src={image}
                            alt={`AI-generated poster design ${index + 1}`}
                            style={posterImageStyle}
                          />

                          <button
                            className="generate-button"
                            onClick={() => handleDownloadImage(image, index + 1)}
                            style={{ marginTop: "15px", width: "100%" }}
                          >
                            ↓ Download Design {index + 1}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {!isGenerating && !error && !generatedContent && (
                <div className="empty-output">
                  <div className="output-icon">✧</div>
                  <h3>Ready to transform</h3>
                  <p>
                    Add source content, customize your audience and tone,
                    and generate your first output.
                  </p>
                </div>
              )}
            </section>
          </>
        )}

        {/* TRUSTTRANSFORM AI PAGE */}
        {!showHistory && !showProjects && activePage === "trust" && (
          <section className="trust-panel">
            <div className="trust-header">
              <div>
                <p className="eyebrow">PROJECT'S SIGNATURE FEATURE</p>
                <h2>◈ TrustTransform AI</h2>
                <p className="description">
                  Intelligent source-consistency verification.
                  Preserve the meaning behind every transformation.
                </p>
              </div>
              <span className="trust-badge">AI VERIFICATION</span>
            </div>

            <div className="trust-features">
              <div className="trust-feature">
                <span>01</span>
                <h3>Fact Consistency</h3>
                <p>Compare generated information with the original source.</p>
              </div>
              <div className="trust-feature">
                <span>02</span>
                <h3>Missing Information</h3>
                <p>Identify important details lost during transformation.</p>
              </div>
              <div className="trust-feature">
                <span>03</span>
                <h3>Source Fidelity</h3>
                <p>Measure how closely the output preserves source meaning.</p>
              </div>
            </div>

            <div className="verification-status">
              <div className="verification-icon">✧</div>
              <div>
                <h3>
                  {isVerifying
                    ? "Verification in progress..."
                    : verificationReport
                      ? "Verification completed"
                      : "Ready for verification"}
                </h3>
                <p>
                  {verificationReport
                    ? "Your verification report is available below."
                    : "Generate content first, then verify it against your original source."}
                </p>
              </div>
              <span className="pending-label">
                {isVerifying ? "Checking" : verificationReport ? "Completed" : "Pending"}
              </span>
            </div>

            {!generatedContent && (
              <div className="empty-output">
                <h3>No generated content available</h3>
                <p>
                  Visit Content Generator and generate content before
                  starting verification.
                </p>
                <button className="generate-button" onClick={() => handleNavigate("generator")}>
                  Go to Content Generator
                </button>
              </div>
            )}

            <button
              className="generate-button"
              onClick={handleVerify}
              disabled={!generatedContent || isVerifying || isGenerating}
            >
              {isVerifying ? "TrustTransform AI is verifying..." : "◈ Verify Generated Content"}
            </button>

            {verificationError && (
              <div className="empty-output">
                <h3>Verification Error</h3>
                <p>{verificationError}</p>
              </div>
            )}

            {verificationReport && (
              <div className="empty-output">
                <h3>TrustTransform AI – Source Fidelity Score</h3>

                {fidelityScore !== null && (
                  <div style={scoreContainerStyle}>
                    <div style={{
                      ...scoreCircleStyle,
                      background: `conic-gradient(${scoreColor} ${fidelityScore}%, #e5e7eb 0%)`,
                    }}>
                      <div style={scoreInnerStyle}>
                        <strong style={{ fontSize: "30px", color: scoreColor }}>
                          {fidelityScore}
                        </strong>
                        <span style={{ fontSize: "12px" }}>/ 100</span>
                      </div>
                    </div>

                    <div>
                      <h2 style={{ color: scoreColor }}>{scoreLabel}</h2>
                      <p>Source Fidelity Score</p>
                      <p style={{ fontSize: "13px", color: "#64748b" }}>
                        AI-generated estimate
                      </p>
                    </div>
                  </div>
                )}

                <h3>Fact Consistency</h3>
                <p style={{ whiteSpace: "pre-wrap" }}>{verificationReport.fact_consistency}</p>
                <h3>Missing Information</h3>
                <p style={{ whiteSpace: "pre-wrap" }}>{verificationReport.missing_information}</p>
                <h3>Meaning Preservation</h3>
                <p style={{ whiteSpace: "pre-wrap" }}>{verificationReport.meaning_preservation}</p>
                <h3>Improvement Suggestions</h3>
                <p style={{ whiteSpace: "pre-wrap" }}>{verificationReport.improvement_suggestions}</p>
                <p style={{ marginTop: "15px", fontSize: "12px" }}>
                  Note: The score is an AI-generated estimate, not a
                  guarantee of factual accuracy.
                </p>
              </div>
            )}
          </section>
        )}

        {/* DOCUMENT CONVERTER PAGE */}
        {!showHistory && !showProjects && activePage === "converter" && (
          <section style={{ padding: "20px 0" }}>
            <p className="eyebrow">DOCUMENT MANAGEMENT</p>
            <h1>Document Converter</h1>
            <p className="description">
              Upload documents and extract their text for AI content
              transformation.
            </p>

            <div className="empty-output" style={{ textAlign: "left", marginTop: "25px" }}>
              <div className="output-icon">▣</div>
              <h2>Upload Your Document</h2>
              <p>Supported formats: TXT, PDF and DOCX. Maximum file size: 15 MB.</p>

              <label className="upload-button" style={{
                display: "inline-block",
                marginTop: "15px",
                cursor: isConvertingDocument ? "not-allowed" : "pointer",
              }}>
                {isConvertingDocument ? "Extracting Text..." : "Choose Document"}
                <input
                  type="file"
                  accept=".txt,.pdf,.docx"
                  hidden
                  disabled={isConvertingDocument}
                  onChange={(e) => handleDocumentUpload(e, false)}
                />
              </label>

              {isConvertingDocument && <p style={{ marginTop: "15px" }}>Please wait. Your document is being processed...</p>}
              {documentError && <p style={errorMessageStyle}>{documentError}</p>}
              {documentSuccess && <p style={successMessageStyle}>{documentSuccess}</p>}
            </div>

            {extractedText && (
              <div className="empty-output" style={{
                textAlign: "left",
                marginTop: "25px",
                border: "1px solid #cbd5e1",
              }}>
                <h2>Extracted Document Text</h2>

                <p><strong>Filename:</strong> {documentFilename}</p>
                <p><strong>Characters extracted:</strong> {documentCharacterCount}</p>

                <textarea
                  value={extractedText}
                  readOnly
                  rows={15}
                  style={{
                    ...projectInputStyle,
                    resize: "vertical",
                    whiteSpace: "pre-wrap",
                    lineHeight: "1.6",
                  }}
                />

                <div style={actionRowStyle}>
                  <button className="generate-button" onClick={handleCopyExtractedText}>
                    Copy Extracted Text
                  </button>

                  <button className="generate-button" onClick={handleDownloadExtractedText}>
                    ↓ Download Extracted Text
                  </button>

                  <button className="generate-button" onClick={handleUseExtractedText}>
                    Use in Content Generator
                  </button>

                  <button onClick={handleClearDocument} style={plainButtonStyle}>
                    Clear
                  </button>
                </div>
              </div>
            )}

            <div className="empty-output" style={{ marginTop: "20px" }}>
              <h3>How it works</h3>
              <p>1. Select a TXT, PDF or DOCX document.</p>
              <p>2. GenTransform extracts readable text.</p>
              <p>3. Preview, copy or download the extracted content.</p>
              <p>4. Send the text to Content Generator.</p>
            </div>
          </section>
        )}

        {/* SETTINGS PAGE */}
        {!showHistory && !showProjects && activePage === "settings" && (
          <section style={{ padding: "20px 0" }}>
            <p className="eyebrow">APPLICATION PREFERENCES</p>
            <h1>Settings</h1>
            <p className="description">Manage your GenTransform workspace.</p>

            <div className="empty-output" style={{ textAlign: "left" }}>
              <h2>Workspace Information</h2>
              <p><strong>Application:</strong> GenTransform</p>
              <p><strong>Platform:</strong> AI Content Studio</p>
              <p><strong>Content Generation:</strong> Gemini AI</p>
              <p><strong>Database:</strong> Supabase</p>
              <p><strong>Image Generation:</strong> Cloudflare AI</p>
            </div>

            <div className="empty-output" style={{ textAlign: "left" }}>
              <h2>Account</h2>
              <p>Manage your current session.</p>
              <button className="generate-button" onClick={handleLogout}>
                Logout
              </button>
            </div>
          </section>
        )}

        <footer>
          Gen AI Content Transformer · Powered by intelligent automation
        </footer>
      </main>
    </div>
  );
}

const navButtonStyle = {
  display: "block",
  width: "100%",
  padding: "10px 12px",
  margin: "4px 0",
  textAlign: "left",
  border: "none",
  background: "transparent",
  color: "inherit",
  font: "inherit",
  cursor: "pointer",
  borderRadius: "6px",
};

const projectInputStyle = {
  display: "block",
  width: "100%",
  boxSizing: "border-box",
  padding: "12px",
  border: "1px solid #cbd5e1",
  borderRadius: "8px",
  marginBottom: "12px",
  font: "inherit",
};

const actionRowStyle = {
  display: "flex",
  gap: "10px",
  flexWrap: "wrap",
  marginTop: "15px",
};

const deleteButtonStyle = {
  padding: "8px 13px",
  border: "1px solid #dc2626",
  borderRadius: "6px",
  background: "white",
  color: "#dc2626",
  cursor: "pointer",
};

const historyHeaderStyle = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "12px",
  flexWrap: "wrap",
  margin: "25px 0",
};

const historyCardStyle = {
  marginBottom: "20px",
  textAlign: "left",
  border: "1px solid #e2e8f0",
};

const metadataStyle = {
  display: "flex",
  gap: "12px",
  flexWrap: "wrap",
  margin: "12px 0",
  fontSize: "13px",
  color: "#475569",
};

const projectCardStyle = {
  marginTop: "25px",
  textAlign: "left",
  border: "1px solid #e2e8f0",
};

const formLabelStyle = {
  display: "block",
  marginBottom: "8px",
};

const plainButtonStyle = {
  padding: "10px 15px",
  cursor: "pointer",
};

const closeButtonStyle = {
  float: "right",
  padding: "7px 12px",
  cursor: "pointer",
};

const projectDetailsStyle = {
  marginTop: "25px",
  textAlign: "left",
  border: "1px solid #cbd5e1",
};

const projectGenerationStyle = {
  padding: "15px",
  marginTop: "15px",
  border: "1px solid #e2e8f0",
  borderRadius: "10px",
};

const errorMessageStyle = {
  color: "#dc2626",
  marginTop: "12px",
};

const successMessageStyle = {
  color: "#16a34a",
  marginTop: "12px",
};

const posterGridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
  gap: "20px",
  marginTop: "20px",
};

const posterCardStyle = {
  padding: "15px",
  border: "1px solid #e2e8f0",
  borderRadius: "12px",
  background: "#ffffff",
  minWidth: 0,
};

const posterImageStyle = {
  display: "block",
  width: "100%",
  height: "auto",
  maxHeight: "500px",
  objectFit: "contain",
  margin: "0 auto",
  borderRadius: "10px",
};

const scoreContainerStyle = {
  display: "flex",
  alignItems: "center",
  gap: "25px",
  padding: "25px",
  margin: "20px 0",
  borderRadius: "16px",
  background: "#f0fdf4",
  flexWrap: "wrap",
};

const scoreCircleStyle = {
  width: "125px",
  height: "125px",
  flexShrink: 0,
  borderRadius: "50%",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
};

const scoreInnerStyle = {
  width: "100px",
  height: "100px",
  borderRadius: "50%",
  background: "white",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
};

export default App;
