"use client";

import { useState, useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import { VideoCard, VideoCardSkeleton } from "@/components/VideoCard";
import { AddVideoForm } from "@/components/AddVideoForm";
import type { Video } from "@/types/database";
import { Library, Info } from "lucide-react";

interface LibraryClientProps {
  initialVideos: Video[];
  username: string;
}

export function LibraryClient({ initialVideos, username }: LibraryClientProps) {
  const [videos, setVideos] = useState<Video[]>(initialVideos);
  const [loading, setLoading] = useState(false);

  // Job progress tracking: { [jobId]: progress }
  const [jobProgress, setJobProgress] = useState<Record<string, number>>({});
  const pollingRef = useRef<Map<string, ReturnType<typeof setInterval>>>(new Map());

  // Subscribe to realtime video changes
  useEffect(() => {
    const supabase = createClient();

    const channel = supabase
      .channel("library-changes")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "videos" },
        (payload) => {
          setVideos((prev) => {
            const exists = prev.find((v) => v.id === payload.new.id);
            if (exists) return prev;
            return [payload.new as Video, ...prev];
          });
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "videos" },
        (payload) => {
          setVideos((prev) =>
            prev.map((v) =>
              v.id === payload.new.id ? (payload.new as Video) : v
            )
          );
        }
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "videos" },
        (payload) => {
          setVideos((prev) => prev.filter((v) => v.id !== payload.old.id));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // Poll job progress for downloading videos
  useEffect(() => {
    const downloadingVideos = videos.filter(
      (v) => v.status === "downloading" || v.status === "queued"
    );

    // Start polling for each downloading video
    downloadingVideos.forEach((video) => {
      if (pollingRef.current.has(video.id)) return;

      const fetchStatus = async () => {
        try {
          // Fetch the job for this video
          const supabase = createClient();
          const { data: job } = await supabase
            .from("download_jobs")
            .select("*")
            .eq("video_id", video.id)
            .order("created_at", { ascending: false })
            .limit(1)
            .single();

          if (job) {
            setJobProgress((prev) => ({ ...prev, [video.id]: job.progress }));
          }
        } catch {}
      };

      fetchStatus();
      const interval = setInterval(fetchStatus, 3000);
      pollingRef.current.set(video.id, interval);
    });

    // Stop polling for completed/errored videos
    videos
      .filter((v) => v.status === "ready" || v.status === "error")
      .forEach((video) => {
        const interval = pollingRef.current.get(video.id);
        if (interval) {
          clearInterval(interval);
          pollingRef.current.delete(video.id);
          setJobProgress((prev) => {
            const next = { ...prev };
            delete next[video.id];
            return next;
          });
        }
      });
  }, [videos]);

  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      pollingRef.current.forEach((interval) => clearInterval(interval));
    };
  }, []);

  const handleDelete = (videoId: string) => {
    setVideos((prev) => prev.filter((v) => v.id !== videoId));
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <Library className="w-6 h-6 text-cinema-accent-gold" />
          <h1 className="text-2xl font-bold text-cinema-text-primary">
            Library
          </h1>
        </div>
        <p className="text-cinema-text-muted">
          Welcome back, <span className="text-cinema-accent-gold font-medium">{username}</span>!
          Paste any video URL below to download it.
        </p>
      </div>

      {/* Add video form */}
      <div className="mb-8">
        <AddVideoForm />
      </div>

      {/* Storage note */}
      <div className="mb-6 flex items-start gap-2 bg-cinema-surface border border-cinema-border rounded-xl p-4">
        <Info className="w-4 h-4 text-cinema-accent-gold flex-shrink-0 mt-0.5" />
        <p className="text-xs text-cinema-text-dim">
          <strong className="text-cinema-text-muted">Storage note:</strong> Supabase free tier supports files up to 50 MB. For full-length movies, upgrade to Supabase Pro ($25/mo) which allows files up to 5 GB.
        </p>
      </div>

      {/* Video grid */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <VideoCardSkeleton key={i} />
          ))}
        </div>
      ) : videos.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="w-20 h-20 rounded-full bg-cinema-card flex items-center justify-center mb-4">
            <Library className="w-10 h-10 text-cinema-text-dim" />
          </div>
          <h3 className="text-lg font-medium text-cinema-text-muted mb-2">
            No videos yet
          </h3>
          <p className="text-sm text-cinema-text-dim max-w-xs">
            Paste a video URL above to get started. Supports YouTube, Telegram,
            and most video sites.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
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
