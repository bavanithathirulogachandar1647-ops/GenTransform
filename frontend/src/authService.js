
import { supabase } from "./supabaseClient";

// Register a new user
export async function registerUser(email, password) {
    const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
    });

    if (error) throw error;
    return data;
}

// Login existing user
export async function loginUser(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
    });

    if (error) throw error;
    return data;
}

// Continue as guest
export async function loginAsGuest() {
    const { data, error } = await supabase.auth.signInAnonymously();

    if (error) throw error;
    return data;
}

// Logout
export async function logoutUser() {
    const { error } = await supabase.auth.signOut();

    if (error) throw error;
}

// Get current user
export async function getCurrentUser() {
    const { data, error } = await supabase.auth.getUser();

    if (error) throw error;
    return data.user;
}

// Send password recovery email
export async function resetPassword(email) {
    const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
            redirectTo: "http://localhost:5173/",
        }
    );

    if (error) throw error;
}
