
import { useState } from "react";
import {
    registerUser,
    loginUser,
    loginAsGuest,
} from "./authService";
import "./Auth.css";

function Auth({ onAuthSuccess }) {
    const [mode, setMode] = useState("login");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    async function handleSubmit(e) {
        e.preventDefault();
        setError("");
        setMessage("");
        setLoading(true);

        try {
            let result;

            if (mode === "register") {
                result = await registerUser(email, password);

                if (result.session) {
                    onAuthSuccess(result.user);
                } else {
                    setMessage(
                        "Registration successful! Please check your email to confirm your account."
                    );
                }
            } else {
                result = await loginUser(email, password);
                onAuthSuccess(result.user);
            }
        } catch (err) {
            setError(err.message || "Authentication failed.");
        } finally {
            setLoading(false);
        }
    }

    async function handleGuestLogin() {
        setError("");
        setMessage("");
        setLoading(true);

        try {
            const result = await loginAsGuest();
            onAuthSuccess(result.user);
        } catch (err) {
            setError(err.message || "Guest login failed.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="auth-page">
            <div className="auth-card">

                <div className="auth-brand">
                    <h1>GenTransform</h1>
                    <p>AI Content Studio</p>
                </div>

                <div className="auth-heading">
                    <h2>
                        {mode === "login"
                            ? "Welcome Back"
                            : "Create Your Account"}
                    </h2>

                    <p>
                        {mode === "login"
                            ? "Sign in to continue your AI content journey."
                            : "Join GenTransform and create smarter content."}
                    </p>
                </div>

                <form onSubmit={handleSubmit}>
                    <label>Email Address</label>

                    <input
                        type="email"
                        placeholder="Enter your email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />

                    <label>Password</label>

                    <input
                        type="password"
                        placeholder="Enter your password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        minLength={6}
                        required
                    />

                    {error && (
                        <div className="auth-error">{error}</div>
                    )}

                    {message && (
                        <div className="auth-message">{message}</div>
                    )}

                    <button
                        type="submit"
                        className="auth-primary-button"
                        disabled={loading}
                    >
                        {loading
                            ? "Please wait..."
                            : mode === "login"
                                ? "Login"
                                : "Create Account"}
                    </button>
                </form>

                <div className="auth-switch">
                    {mode === "login"
                        ? "Don't have an account?"
                        : "Already have an account?"}

                    <button
                        type="button"
                        onClick={() => {
                            setMode(mode === "login" ? "register" : "login");
                            setError("");
                            setMessage("");
                        }}
                    >
                        {mode === "login" ? "Register" : "Login"}
                    </button>
                </div>

                <div className="auth-divider">
                    <span>OR</span>
                </div>

                <button
                    type="button"
                    className="auth-guest-button"
                    onClick={handleGuestLogin}
                    disabled={loading}
                >
                    Continue as Guest
                </button>

                <p className="auth-footer">
                    Powered by GenTransform AI
                </p>

            </div>
        </div>
    );
}

export default Auth;
