"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Film, Plus, LogIn, Loader2 } from "lucide-react";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { useGlobalToast } from "@/components/ToastContainer";
import { useUser } from "@/hooks/useUser";

function RoomsPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { addToast } = useGlobalToast();
  const { user, loading: userLoading } = useUser();

  const [roomName, setRoomName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);

  // Auto-fill join code from URL
  useEffect(() => {
    const code = searchParams.get("join");
    if (code) {
      setJoinCode(code.toUpperCase());
    }
  }, [searchParams]);

  // Auto-submit if join code from URL
  useEffect(() => {
    const code = searchParams.get("join");
    if (code && user && !userLoading) {
      handleJoin(undefined, code.toUpperCase());
    }
  }, [user, userLoading, searchParams]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleCreate = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!roomName.trim()) return;

    setCreating(true);
    try {
      const res = await fetch("/api/rooms/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: roomName.trim() }),
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "Failed to create room");

      addToast(`Room "${data.room.name}" created!`, "success");
      router.push(`/rooms/${data.room.id}`);
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : "Failed to create room",
        "error"
      );
      setCreating(false);
    }
  };

  const handleJoin = async (e?: React.FormEvent, codeOverride?: string) => {
    e?.preventDefault();
    const code = (codeOverride || joinCode).trim().toUpperCase();
    if (!code) return;

    setJoining(true);
    try {
      const res = await fetch("/api/rooms/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "Room not found");

      addToast(`Joined "${data.room.name}"!`, "success");
      router.push(`/rooms/${data.room.id}`);
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : "Room not found",
        "error"
      );
      setJoining(false);
    }
  };

  if (userLoading) {
    return (
      <div className="min-h-screen bg-cinema-bg flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-cinema-accent-red animate-spin" />
      </div>
    );
  }

  if (!user) {
    router.replace("/");
    return null;
  }

  return (
    <>
      <Navbar />
      <main className="pt-16 min-h-screen bg-cinema-bg">
        <div className="max-w-3xl mx-auto px-4 py-10">
          {/* Header */}
          <div className="text-center mb-10">
            <div className="w-14 h-14 bg-cinema-accent-red rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Film className="w-7 h-7 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-cinema-text-primary">
              Watch Rooms
            </h1>
            <p className="text-cinema-text-muted mt-2">
              Create a room or join one to watch together
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {/* Create Room */}
            <div className="bg-cinema-card border border-cinema-border rounded-2xl p-6 hover:border-cinema-accent-red/30 transition-colors">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-lg bg-cinema-accent-red/10 flex items-center justify-center">
                  <Plus className="w-4 h-4 text-cinema-accent-red" />
                </div>
                <h2 className="text-lg font-semibold text-cinema-text-primary">
                  Create Room
                </h2>
              </div>
              <p className="text-sm text-cinema-text-dim mb-5">
                Start a new watch party. Share the room code with friends.
              </p>

              <form onSubmit={handleCreate} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-cinema-text-muted mb-1.5">
                    Room name
                  </label>
                  <input
                    type="text"
                    value={roomName}
                    onChange={(e) => setRoomName(e.target.value)}
                    placeholder="e.g. Movie Night, Friday Vibes..."
                    maxLength={50}
                    className="w-full bg-cinema-surface border border-cinema-border rounded-xl px-4 py-2.5 text-cinema-text-primary placeholder-cinema-text-dim text-sm focus:outline-none focus:border-cinema-accent-red transition-colors"
                  />
                </div>
                <button
                  type="submit"
                  disabled={creating || !roomName.trim()}
                  className="w-full py-2.5 bg-cinema-accent-red hover:bg-cinema-accent-red-hover disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium rounded-xl transition-colors flex items-center justify-center gap-2 text-sm"
                >
                  {creating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4" />
                      Create Room
                    </>
                  )}
                </button>
              </form>
            </div>

            {/* Join Room */}
            <div className="bg-cinema-card border border-cinema-border rounded-2xl p-6 hover:border-cinema-accent-gold/30 transition-colors">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-lg bg-cinema-accent-gold/10 flex items-center justify-center">
                  <LogIn className="w-4 h-4 text-cinema-accent-gold" />
                </div>
                <h2 className="text-lg font-semibold text-cinema-text-primary">
                  Join Room
                </h2>
              </div>
              <p className="text-sm text-cinema-text-dim mb-5">
                Enter a 6-character room code to join an existing watch party.
              </p>

              <form onSubmit={handleJoin} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-cinema-text-muted mb-1.5">
                    Room code
                  </label>
                  <input
                    type="text"
                    value={joinCode}
                    onChange={(e) =>
                      setJoinCode(e.target.value.toUpperCase().slice(0, 6))
                    }
                    placeholder="e.g. X4K9PZ"
                    maxLength={6}
                    className="w-full bg-cinema-surface border border-cinema-border rounded-xl px-4 py-2.5 text-cinema-text-primary placeholder-cinema-text-dim text-sm font-mono tracking-widest uppercase focus:outline-none focus:border-cinema-accent-gold transition-colors"
                  />
                </div>
                <button
                  type="submit"
                  disabled={joining || joinCode.length < 6}
                  className="w-full py-2.5 bg-cinema-accent-gold/10 border border-cinema-accent-gold/30 hover:bg-cinema-accent-gold/20 disabled:opacity-50 disabled:cursor-not-allowed text-cinema-accent-gold font-medium rounded-xl transition-colors flex items-center justify-center gap-2 text-sm"
                >
                  {joining ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Joining...
                    </>
                  ) : (
                    <>
                      <LogIn className="w-4 h-4" />
                      Join Room
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>

          {/* Back link */}
          <div className="text-center mt-8">
            <Link
              href="/library"
              className="text-sm text-cinema-text-dim hover:text-cinema-text-muted transition-colors"
            >
              ← Back to Library
            </Link>
          </div>
        </div>
      </main>
    </>
  );
}

export default function RoomsPage() {
  return (
    <Suspense>
      <RoomsPageContent />
    </Suspense>
  );
}
