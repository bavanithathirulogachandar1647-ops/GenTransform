
import { supabase } from "./supabaseClient";

// Save generated content
export async function saveGeneration({
    sourceContent,
    generatedContent,
    contentFormat,
    audience,
    tone,
    imageUrl = null,
    fidelityScore = null,
    verificationReport = null,
}) {
    const {
        data: { user },
        error: userError,
    } = await supabase.auth.getUser();

    if (userError) throw userError;

    if (!user) {
        throw new Error("Please log in before saving generation history.");
    }

    const { data, error } = await supabase
        .from("generation_history")
        .insert([
            {
                user_id: user.id,
                source_content: sourceContent,
                generated_content: generatedContent,
                content_format: contentFormat,
                audience,
                tone,
                image_url: imageUrl,
                fidelity_score: fidelityScore,
                verification_report: verificationReport,
            },
        ])
        .select()
        .single();

    if (error) throw error;

    return data;
}

// Get current user's generation history
export async function getGenerationHistory() {
    const {
        data: { user },
        error: userError,
    } = await supabase.auth.getUser();

    if (userError) throw userError;

    if (!user) {
        throw new Error("Please log in to view your history.");
    }

    const { data, error } = await supabase
        .from("generation_history")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

    if (error) throw error;

    return data;
}

// Delete a history record
export async function deleteGeneration(id) {
    const { error } = await supabase
        .from("generation_history")
        .delete()
        .eq("id", id);

    if (error) throw error;
}
