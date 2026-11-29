"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Play,
  Trash2,
  Clock,
  Subtitles,
  AlertCircle,
  Loader2,
  Users,
} from "lucide-react";
import type { Video } from "@/types/database";
import { formatDuration } from "@/lib/format";
import { useGlobalToast } from "./ToastContainer";

interface VideoCardProps {
  video: Video;
  onDelete?: (videoId: string) => void;
  onWatchInRoom?: (videoId: string) => void;
  showProgress?: boolean;
  jobProgress?: number;
}

export function VideoCard({
  video,
  onDelete,
  onWatchInRoom,
  jobProgress,
}: VideoCardProps) {
  const [deleting, setDeleting] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const { addToast } = useGlobalToast();

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const res = await fetch("/api/videos/delete", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ videoId: video.id }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to delete");
      }

      addToast("Video deleted successfully", "success");
      onDelete?.(video.id);
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : "Failed to delete video",
        "error"
      );
    } finally {
      setDeleting(false);
      setShowConfirm(false);
    }
  };

  const isReady = video.status === "ready";
  const isDownloading =
    video.status === "downloading" || video.status === "queued";
  const isError = video.status === "error";

  return (
    <div className="bg-cinema-card border border-cinema-border rounded-xl overflow-hidden group hover:border-cinema-accent-red/40 transition-all duration-200 hover:shadow-lg hover:shadow-cinema-accent-red/5">
      {/* Thumbnail */}
      <div className="relative aspect-video bg-cinema-surface">
        {video.thumbnail_url ? (
          <Image
            src={video.thumbnail_url}
            alt={video.title}
            fill
            className="object-cover"
            unoptimized
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-16 h-16 rounded-full bg-cinema-border flex items-center justify-center">
              <Play className="w-6 h-6 text-cinema-text-dim ml-1" />
            </div>
          </div>
        )}

        {/* Status overlay */}
        {isDownloading && (
          <div className="absolute inset-0 bg-cinema-bg/80 flex flex-col items-center justify-center gap-2">
            <Loader2 className="w-8 h-8 text-cinema-accent-red animate-spin" />
            <span className="text-xs text-cinema-text-muted font-medium">
              {video.status === "queued" ? "Queued..." : "Downloading..."}
            </span>
            {typeof jobProgress === "number" && jobProgress > 0 && (
              <div className="w-24 h-1 bg-cinema-border rounded-full overflow-hidden">
                <div
                  className="h-full bg-cinema-accent-red rounded-full transition-all"
                  style={{ width: `${jobProgress}%` }}
                />
              </div>
            )}
          </div>
        )}

        {isError && (
          <div className="absolute inset-0 bg-cinema-bg/80 flex flex-col items-center justify-center gap-2 p-4">
            <AlertCircle className="w-8 h-8 text-red-500" />
            <span className="text-xs text-red-400 font-medium text-center line-clamp-2">
              {video.error_msg || "Download failed"}
            </span>
          </div>
        )}

        {/* Duration badge */}
        {isReady && video.duration && (
          <div className="absolute bottom-2 right-2 bg-cinema-bg/90 text-cinema-text-muted text-xs px-2 py-0.5 rounded-md flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {formatDuration(video.duration)}
          </div>
        )}
      </div>

      {/* Info */}
      <div className="p-3">
        <h3
          className="text-cinema-text-primary text-sm font-medium line-clamp-2 mb-2"
          title={video.title}
        >
          {video.title}
        </h3>

        {/* Subtitle language chips */}
        {isReady && video.subtitles.length > 0 && (
          <div className="flex items-center gap-1 mb-3 flex-wrap">
            <Subtitles className="w-3 h-3 text-cinema-text-dim flex-shrink-0" />
            {video.subtitles.slice(0, 4).map((sub) => (
              <span
                key={sub.lang}
                className="text-xs bg-cinema-surface border border-cinema-border rounded px-1.5 py-0.5 text-cinema-text-dim"
              >
                {sub.lang.toUpperCase()}
              </span>
            ))}
            {video.subtitles.length > 4 && (
              <span className="text-xs text-cinema-text-dim">
                +{video.subtitles.length - 4}
              </span>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center gap-2">
          {isReady && (
            <>
              <Link
                href={`/watch/${video.id}`}
                className="flex-1 flex items-center justify-center gap-1.5 py-1.5 bg-cinema-accent-red hover:bg-cinema-accent-red-hover text-white text-xs font-medium rounded-lg transition-colors"
              >
                <Play className="w-3 h-3" />
                Watch
              </Link>
              {onWatchInRoom && (
                <button
                  onClick={() => onWatchInRoom(video.id)}
                  className="flex items-center justify-center gap-1.5 py-1.5 px-3 bg-cinema-surface hover:bg-cinema-border text-cinema-text-muted text-xs font-medium rounded-lg transition-colors"
                  title="Add to room"
                >
                  <Users className="w-3 h-3" />
                </button>
              )}
            </>
          )}

          {/* Delete button */}
          {!showConfirm ? (
            <button
              onClick={() => setShowConfirm(true)}
              disabled={deleting}
              className="p-1.5 text-cinema-text-dim hover:text-red-400 transition-colors rounded-lg hover:bg-red-500/10"
              title="Delete video"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          ) : (
            <div className="flex items-center gap-1 ml-auto">
              <span className="text-xs text-cinema-text-dim">Delete?</span>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="text-xs px-2 py-1 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded transition-colors"
              >
                {deleting ? "..." : "Yes"}
              </button>
              <button
                onClick={() => setShowConfirm(false)}
                className="text-xs px-2 py-1 bg-cinema-surface hover:bg-cinema-border text-cinema-text-muted rounded transition-colors"
              >
                No
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function VideoCardSkeleton() {
  return (
    <div className="bg-cinema-card border border-cinema-border rounded-xl overflow-hidden animate-pulse">
      <div className="aspect-video bg-cinema-surface" />
      <div className="p-3 space-y-2">
        <div className="h-4 bg-cinema-surface rounded w-3/4" />
        <div className="h-3 bg-cinema-surface rounded w-1/2" />
        <div className="h-7 bg-cinema-surface rounded" />
      </div>
    </div>
  );
}
