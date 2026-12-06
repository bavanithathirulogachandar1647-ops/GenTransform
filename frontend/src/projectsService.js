
import { supabase } from "./supabaseClient";

// Get all projects belonging to the current user
export async function getProjects() {
    const {
        data: { user },
        error: userError,
    } = await supabase.auth.getUser();

    if (userError) throw userError;
    if (!user) throw new Error("Please log in first.");

    const { data, error } = await supabase
        .from("projects")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

    if (error) throw error;

    return data;
}

// Create a new project
export async function createProject(name, description = "") {
    const {
        data: { user },
        error: userError,
    } = await supabase.auth.getUser();

    if (userError) throw userError;
    if (!user) throw new Error("Please log in first.");

    const { data, error } = await supabase
        .from("projects")
        .insert([
            {
                user_id: user.id,
                name,
                description,
            },
        ])
        .select()
        .single();

    if (error) throw error;

    return data;
}

// Update a project
export async function updateProject(id, name, description = "") {
    const { data, error } = await supabase
        .from("projects")
        .update({ name, description })
        .eq("id", id)
        .select()
        .single();

    if (error) throw error;

    return data;
}

// Delete a project
export async function deleteProject(id) {
    const { error } = await supabase
        .from("projects")
        .delete()
        .eq("id", id);

    if (error) throw error;
}
