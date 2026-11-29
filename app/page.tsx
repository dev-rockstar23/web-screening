"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Film, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useGlobalToast } from "@/components/ToastContainer";

export default function LandingPage() {
  const router = useRouter();
  const { addToast } = useGlobalToast();
  const [username, setUsername] = useState("");
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);

  // Check existing session
  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user?.user_metadata?.username) {
        router.replace("/library");
      } else {
        setChecking(false);
      }
    });
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = username.trim();

    if (!trimmed) return;
    if (trimmed.length < 2) {
      addToast("Username must be at least 2 characters", "error");
      return;
    }
    if (trimmed.length > 24) {
      addToast("Username must be 24 characters or less", "error");
      return;
    }
    if (!/^[a-zA-Z0-9_]+$/.test(trimmed)) {
      addToast("Username can only contain letters, numbers, and underscores", "error");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();

      // Sign in anonymously
      const { data: signInData, error: signInError } =
        await supabase.auth.signInAnonymously();
      if (signInError) {
        console.error("SignIn error:", signInError);
        throw new Error(signInError.message);
      }

      const user = signInData.user;
      if (!user) throw new Error("No user returned");

      // Update user metadata with username
      const { error: updateError } = await supabase.auth.updateUser({
        data: { username: trimmed },
      });
      if (updateError) throw updateError;

      // Upsert into users table — if username exists, append random suffix
      let finalUsername = trimmed;
      const { error: dbError } = await supabase.from("users").upsert(
        { id: user.id, username: finalUsername },
        { onConflict: "id" }
      );

      if (dbError && dbError.code === "23505") {
        // Username taken — append 4 random digits
        finalUsername = `${trimmed}${Math.floor(1000 + Math.random() * 9000)}`;
        const { error: retryError } = await supabase.from("users").upsert(
          { id: user.id, username: finalUsername },
          { onConflict: "id" }
        );
        if (retryError) throw retryError;
      } else if (dbError) {
        throw dbError;
      }

      // Update metadata with final username
      await supabase.auth.updateUser({ data: { username: finalUsername } });

      router.push("/library");
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : "Failed to sign in",
        "error"
      );
      setLoading(false);
    }
  };

  if (checking) {
    return (
      <div className="min-h-screen bg-cinema-bg flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-cinema-accent-red animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cinema-bg flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Background gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-cinema-accent-red/5 via-transparent to-cinema-accent-gold/5 pointer-events-none" />

      {/* Decorative circles */}
      <div className="absolute top-20 left-20 w-64 h-64 bg-cinema-accent-red/5 rounded-full blur-3xl" />
      <div className="absolute bottom-20 right-20 w-64 h-64 bg-cinema-accent-gold/5 rounded-full blur-3xl" />

      <div className="relative z-10 w-full max-w-md animate-fade-in">
        {/* Logo */}
        <div className="flex flex-col items-center mb-10">
          <div className="w-16 h-16 bg-cinema-accent-red rounded-2xl flex items-center justify-center mb-4 shadow-lg shadow-cinema-accent-red/30">
            <Film className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-4xl font-bold text-cinema-text-primary tracking-tight">
            Cine<span className="text-cinema-accent-gold">Sync</span>
          </h1>
          <p className="text-cinema-text-muted mt-2 text-center">
            Watch together. Stay in sync.
          </p>
        </div>

        {/* Login card */}
        <div className="bg-cinema-card border border-cinema-border rounded-2xl p-8 shadow-2xl">
          <h2 className="text-lg font-semibold text-cinema-text-primary mb-1">
            Choose your name
          </h2>
          <p className="text-sm text-cinema-text-dim mb-6">
            No sign-up needed — just pick a name and start watching.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="username"
                className="block text-sm font-medium text-cinema-text-muted mb-2"
              >
                Display name
              </label>
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. Amey, MovieNerd, Riya..."
                maxLength={24}
                autoFocus
                className="w-full bg-cinema-surface border border-cinema-border rounded-xl px-4 py-3 text-cinema-text-primary placeholder-cinema-text-dim focus:outline-none focus:border-cinema-accent-red transition-colors"
              />
              <p className="text-xs text-cinema-text-dim mt-1">
                Letters, numbers, underscores only
              </p>
            </div>

            <button
              type="submit"
              disabled={loading || !username.trim()}
              className="w-full py-3 bg-cinema-accent-red hover:bg-cinema-accent-red-hover disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold rounded-xl transition-colors flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Entering...
                </>
              ) : (
                "Enter CineSync →"
              )}
            </button>
          </form>
        </div>

        {/* Features */}
        <div className="mt-8 grid grid-cols-3 gap-4 text-center">
          {[
            { icon: "⬇️", label: "Download any video" },
            { icon: "🎬", label: "Watch in sync" },
            { icon: "👥", label: "Invite friends" },
          ].map((f) => (
            <div key={f.label} className="flex flex-col items-center gap-1">
              <span className="text-2xl">{f.icon}</span>
              <span className="text-xs text-cinema-text-dim">{f.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
