"use client";

import { useState, useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import { VideoCard, VideoCardSkeleton } from "@/components/VideoCard";
import { AddVideoForm } from "@/components/AddVideoForm";
import type { Video } from "@/types/database";
import { Library, Info, ChevronDown, ChevronUp } from "lucide-react";

interface LibraryClientProps {
  initialVideos: Video[];
  username: string;
}

export function LibraryClient({ initialVideos, username }: LibraryClientProps) {
  const [videos, setVideos] = useState<Video[]>(initialVideos);
  const [loading] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [jobProgress, setJobProgress] = useState<Record<string, number>>({});
  const pollingRef = useRef<Map<string, ReturnType<typeof setInterval>>>(new Map());

  // Realtime video changes
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel("library-changes")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "videos" }, (payload) => {
        setVideos((prev) => {
          if (prev.find((v) => v.id === payload.new.id)) return prev;
          return [payload.new as Video, ...prev];
        });
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "videos" }, (payload) => {
        setVideos((prev) => prev.map((v) => v.id === payload.new.id ? payload.new as Video : v));
      })
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "videos" }, (payload) => {
        setVideos((prev) => prev.filter((v) => v.id !== payload.old.id));
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  // Poll job progress for downloading videos
  useEffect(() => {
    videos
      .filter((v) => v.status === "downloading" || v.status === "queued")
      .forEach((video) => {
        if (pollingRef.current.has(video.id)) return;
        const fetchStatus = async () => {
          try {
            const supabase = createClient();
            const { data: job } = await supabase
              .from("download_jobs").select("*").eq("video_id", video.id)
              .order("created_at", { ascending: false }).limit(1).single();
            if (job) setJobProgress((prev) => ({ ...prev, [video.id]: job.progress }));
          } catch {}
        };
        fetchStatus();
        const interval = setInterval(fetchStatus, 3000);
        pollingRef.current.set(video.id, interval);
      });

    videos
      .filter((v) => v.status === "ready" || v.status === "error")
      .forEach((video) => {
        const interval = pollingRef.current.get(video.id);
        if (interval) {
          clearInterval(interval);
          pollingRef.current.delete(video.id);
          setJobProgress((prev) => { const n = { ...prev }; delete n[video.id]; return n; });
        }
      });
  }, [videos]);

  useEffect(() => {
    return () => { pollingRef.current.forEach((i) => clearInterval(i)); };
  }, []);

  const handleDelete = (videoId: string) => {
    setVideos((prev) => prev.filter((v) => v.id !== videoId));
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-4 py-5 sm:py-8">
      {/* Header */}
      <div className="mb-5">
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-2">
            <Library className="w-5 h-5 text-[#f5c518]" />
            <h1 className="text-xl sm:text-2xl font-bold text-white">Library</h1>
          </div>
          {/* Mobile: toggle add form */}
          <button
            onClick={() => setShowAddForm((v) => !v)}
            className="md:hidden flex items-center gap-1.5 px-3 py-2 bg-[#e50914] text-white text-sm font-medium rounded-xl active:bg-[#f40612]"
          >
            {showAddForm ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            Add Video
          </button>
        </div>
        <p className="text-sm text-[#9ca3af]">
          Hey <span className="text-[#f5c518] font-medium">{username}</span>! Paste a URL to download a video.
        </p>
      </div>

      {/* Add form — always visible on desktop, toggle on mobile */}
      <div className={`mb-5 ${showAddForm ? "block" : "hidden md:block"}`}>
        <AddVideoForm onVideoAdded={() => setShowAddForm(false)} />
      </div>

      {/* Storage note */}
      <div className="mb-5 flex items-start gap-2 bg-[#141414] border border-[#2a2a2a] rounded-xl p-3">
        <Info className="w-4 h-4 text-[#f5c518] flex-shrink-0 mt-0.5" />
        <p className="text-xs text-[#6b7280]">
          Free Supabase tier supports files up to <strong className="text-[#9ca3af]">50 MB</strong>.
          For full movies upgrade to Supabase Pro (5 GB/file).
        </p>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {Array.from({ length: 6 }).map((_, i) => <VideoCardSkeleton key={i} />)}
        </div>
      ) : videos.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="w-16 h-16 rounded-full bg-[#1a1a1a] flex items-center justify-center mb-4">
            <Library className="w-8 h-8 text-[#6b7280]" />
          </div>
          <h3 className="text-base font-medium text-[#9ca3af] mb-2">No videos yet</h3>
          <p className="text-sm text-[#6b7280] max-w-xs">
            Tap "Add Video" above and paste a YouTube or any video URL.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {videos.map((video) => (
            <VideoCard
              key={video.id}
              video={video}
              onDelete={handleDelete}
              jobProgress={jobProgress[video.id]}
            />
          ))}
        </div>
      )}
    </div>
  );
}
