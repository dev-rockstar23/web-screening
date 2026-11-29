"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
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

  useEffect(() => {
    const code = searchParams.get("join");
    if (code) setJoinCode(code.toUpperCase());
  }, [searchParams]);

  useEffect(() => {
    const code = searchParams.get("join");
    if (code && user && !userLoading) handleJoin(undefined, code.toUpperCase());
  }, [user, userLoading, searchParams]); // eslint-disable-line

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
      addToast(err instanceof Error ? err.message : "Failed to create room", "error");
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
      addToast(err instanceof Error ? err.message : "Room not found", "error");
      setJoining(false);
    }
  };

  if (userLoading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-[#e50914] animate-spin" />
      </div>
    );
  }

  if (!user) { router.replace("/"); return null; }

  return (
    <>
      <Navbar />
      <main className="pt-14 md:pt-16 pb-bottom-nav md:pb-0 min-h-screen bg-[#0a0a0a]">
        <div className="max-w-2xl mx-auto px-4 py-6 sm:py-10">

          {/* Header */}
          <div className="text-center mb-8">
            <div className="w-12 h-12 sm:w-14 sm:h-14 bg-[#e50914] rounded-2xl flex items-center justify-center mx-auto mb-3">
              <Film className="w-6 h-6 sm:w-7 sm:h-7 text-white" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white">Watch Rooms</h1>
            <p className="text-[#9ca3af] mt-1 text-sm sm:text-base">
              Create a room or join one to watch together
            </p>
          </div>

          {/* Cards — stack on mobile, side by side on tablet+ */}
          <div className="flex flex-col sm:grid sm:grid-cols-2 gap-4">

            {/* Create Room */}
            <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-2xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 rounded-xl bg-[#e50914]/10 flex items-center justify-center">
                  <Plus className="w-4 h-4 text-[#e50914]" />
                </div>
                <h2 className="text-base font-semibold text-white">Create Room</h2>
              </div>
              <p className="text-xs text-[#6b7280] mb-4">
                Start a new watch party and share the code with friends.
              </p>
              <form onSubmit={handleCreate} className="space-y-3">
                <input
                  type="text"
                  value={roomName}
                  onChange={(e) => setRoomName(e.target.value)}
                  placeholder="Room name, e.g. Movie Night"
                  maxLength={50}
                  className="w-full bg-[#141414] border border-[#2a2a2a] rounded-xl px-4 py-3 text-white placeholder-[#6b7280] text-sm focus:outline-none focus:border-[#e50914] transition-colors"
                />
                <button
                  type="submit"
                  disabled={creating || !roomName.trim()}
                  className="w-full py-3 bg-[#e50914] disabled:opacity-50 text-white font-semibold rounded-xl transition-colors active:bg-[#f40612] flex items-center justify-center gap-2 text-sm"
                >
                  {creating ? <><Loader2 className="w-4 h-4 animate-spin" />Creating...</> : <><Plus className="w-4 h-4" />Create Room</>}
                </button>
              </form>
            </div>

            {/* Join Room */}
            <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-2xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 rounded-xl bg-[#f5c518]/10 flex items-center justify-center">
                  <LogIn className="w-4 h-4 text-[#f5c518]" />
                </div>
                <h2 className="text-base font-semibold text-white">Join Room</h2>
              </div>
              <p className="text-xs text-[#6b7280] mb-4">
                Enter a 6-character room code to join a watch party.
              </p>
              <form onSubmit={handleJoin} className="space-y-3">
                <input
                  type="text"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase().slice(0, 6))}
                  placeholder="Enter code e.g. X4K9PZ"
                  maxLength={6}
                  className="w-full bg-[#141414] border border-[#2a2a2a] rounded-xl px-4 py-3 text-white placeholder-[#6b7280] text-base font-mono tracking-[0.3em] uppercase focus:outline-none focus:border-[#f5c518] transition-colors"
                />
                <button
                  type="submit"
                  disabled={joining || joinCode.length < 6}
                  className="w-full py-3 bg-[#f5c518]/10 border border-[#f5c518]/30 disabled:opacity-50 text-[#f5c518] font-semibold rounded-xl transition-colors active:bg-[#f5c518]/20 flex items-center justify-center gap-2 text-sm"
                >
                  {joining ? <><Loader2 className="w-4 h-4 animate-spin" />Joining...</> : <><LogIn className="w-4 h-4" />Join Room</>}
                </button>
              </form>
            </div>
          </div>

          <div className="text-center mt-6">
            <Link href="/library" className="text-sm text-[#6b7280] active:text-[#9ca3af]">
              ← Back to Library
            </Link>
          </div>
        </div>
      </main>
    </>
  );
}

export default function RoomsPage() {
  return <Suspense><RoomsPageContent /></Suspense>;
}
