
import { useEffect, useState } from "react";
import App from "./App";
import Auth from "./Auth";
import { supabase } from "./supabaseClient";

function AuthGate() {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        supabase.auth.getSession().then(({ data, error }) => {
            if (!error) {
                setUser(data.session?.user ?? null);
            }
            setLoading(false);
        });

        const {
            data: { subscription },
        } = supabase.auth.onAuthStateChange((_event, session) => {
            setUser(session?.user ?? null);
            setLoading(false);
        });

        return () => subscription.unsubscribe();
    }, []);

    if (loading) {
        return <div style={{ textAlign: "center", padding: "50px" }}>
            Loading GenTransform...
        </div>;
    }

    return user ? <App /> : <Auth onAuthSuccess={setUser} />;
}

export default AuthGate;
