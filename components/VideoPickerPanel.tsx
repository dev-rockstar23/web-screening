"use client";

import Image from "next/image";
import { Play, Library } from "lucide-react";
import type { Video } from "@/types/database";
import { formatDuration } from "@/lib/format";
import { cn } from "@/lib/utils";

interface VideoPickerPanelProps {
  videos: Video[];
  currentVideoId: string | null;
  onSelect: (videoId: string) => void;
}

export function VideoPickerPanel({
  videos,
  currentVideoId,
  onSelect,
}: VideoPickerPanelProps) {
  const readyVideos = videos.filter((v) => v.status === "ready");

  return (
    <div className="bg-cinema-card border border-cinema-border rounded-xl overflow-hidden h-full flex flex-col">
      {/* Header */}
      <div className="px-4 py-3 border-b border-cinema-border flex items-center gap-2 flex-shrink-0">
        <Library className="w-4 h-4 text-cinema-accent-gold" />
        <h3 className="text-sm font-semibold text-cinema-text-primary">
          Library
        </h3>
        <span className="text-xs text-cinema-text-dim ml-auto">
          {readyVideos.length} videos
        </span>
      </div>

      {/* Video list */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {readyVideos.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <Library className="w-8 h-8 text-cinema-text-dim mb-2" />
            <p className="text-xs text-cinema-text-dim">No videos yet</p>
            <p className="text-xs text-cinema-text-dim">Add videos in Library</p>
          </div>
        ) : (
          readyVideos.map((video) => (
            <button
              key={video.id}
              onClick={() => onSelect(video.id)}
              className={cn(
                "w-full flex items-center gap-2.5 p-2 rounded-lg transition-all text-left",
                currentVideoId === video.id
                  ? "bg-cinema-accent-red/10 border border-cinema-accent-red/30"
                  : "hover:bg-cinema-surface border border-transparent"
              )}
            >
              {/* Thumbnail */}
              <div className="relative w-14 h-9 rounded bg-cinema-surface flex-shrink-0 overflow-hidden">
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
                    <Play className="w-3 h-3 text-cinema-text-dim" />
                  </div>
                )}
                {currentVideoId === video.id && (
                  <div className="absolute inset-0 bg-cinema-accent-red/20 flex items-center justify-center">
                    <div className="w-2 h-2 bg-cinema-accent-red rounded-full animate-pulse" />
                  </div>
                )}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-cinema-text-primary truncate">
                  {video.title}
                </p>
                {video.duration && (
                  <p className="text-xs text-cinema-text-dim">
                    {formatDuration(video.duration)}
                  </p>
                )}
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
