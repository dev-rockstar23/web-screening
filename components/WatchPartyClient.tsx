"use client";

import { useRef, useState, useCallback } from "react";
import type { Room, Video } from "@/types/database";
import type { SubtitleTrack } from "@/types/database";
import { VideoPlayer } from "./VideoPlayer";
import { ParticipantsPanel } from "./ParticipantsPanel";
import { VideoPickerPanel } from "./VideoPickerPanel";
import { RoomHeader } from "./RoomHeader";
import { useWatchParty } from "@/hooks/useWatchParty";
import { usePresence } from "@/hooks/usePresence";
import { useGlobalToast } from "./ToastContainer";
import { Film } from "lucide-react";

interface WatchPartyClientProps {
  room: Room;
  videos: Video[];
  userId: string;
  username: string;
  initialVideoUrl?: string | null;
  initialSubtitles?: SubtitleTrack[];
}

export function WatchPartyClient({
  room,
  videos,
  userId,
  username,
  initialVideoUrl,
  initialSubtitles = [],
}: WatchPartyClientProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const { addToast } = useGlobalToast();

  const [currentVideoId, setCurrentVideoId] = useState<string | null>(
    room.current_video_id
  );
  const [videoSrc, setVideoSrc] = useState<string | null>(
    initialVideoUrl ?? null
  );
  const [subtitles, setSubtitles] = useState<SubtitleTrack[]>(initialSubtitles);

  const handleVideoChange = useCallback(
    async (videoId: string) => {
      setCurrentVideoId(videoId);
      // Fetch new signed URLs
      try {
        const res = await fetch(
          `/api/videos/signed-url?videoId=${videoId}`
        );
        if (res.ok) {
          const data = await res.json();
          setVideoSrc(data.videoUrl);
          setSubtitles(data.subtitles ?? []);
          // Seek to 0 when video changes
          if (videoRef.current) {
            videoRef.current.currentTime = 0;
            videoRef.current.pause();
          }
        }
      } catch {
        addToast("Failed to load video", "error");
      }
    },
    [addToast]
  );

  const { broadcastPlayback, broadcastVideoChange } = useWatchParty(
    room.id,
    videoRef,
    userId,
    handleVideoChange
  );

  const { participants } = usePresence(room.id, userId, username);

  const handleSelectVideo = async (videoId: string) => {
    // Update DB
    await fetch(`/api/rooms/${room.id}/video`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ videoId }),
    });

    // Apply locally
    await handleVideoChange(videoId);

    // Broadcast to others
    await broadcastVideoChange(videoId);
    addToast("Video changed for everyone", "info");
  };

  const handleSyncNow = async () => {
    if (videoRef.current) {
      await broadcastPlayback("sync");
      addToast("Synced all participants!", "success");
    }
  };

  return (
    <div className="flex flex-col h-screen bg-cinema-bg overflow-hidden">
      {/* Header */}
      <RoomHeader
        room={room}
        participantCount={participants.length}
        onSyncNow={handleSyncNow}
      />

      {/* Main content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left sidebar: video picker */}
        <div className="hidden lg:flex w-56 xl:w-64 flex-shrink-0 p-3 pr-0">
          <VideoPickerPanel
            videos={videos}
            currentVideoId={currentVideoId}
            onSelect={handleSelectVideo}
          />
        </div>

        {/* Center: video player */}
        <div className="flex-1 p-3 flex flex-col min-w-0">
          {videoSrc ? (
            <VideoPlayer
              src={videoSrc}
              title={
                videos.find((v) => v.id === currentVideoId)?.title
              }
              subtitles={subtitles}
              onPlay={(ts) => broadcastPlayback("play")}
              onPause={(ts) => broadcastPlayback("pause")}
              onSeeked={(ts) => broadcastPlayback("seek")}
              videoRef={videoRef}
              isWatchParty
            />
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center bg-cinema-card border border-cinema-border rounded-xl gap-4">
              <div className="w-16 h-16 rounded-full bg-cinema-surface flex items-center justify-center">
                <Film className="w-8 h-8 text-cinema-text-dim" />
              </div>
              <div className="text-center">
                <p className="text-cinema-text-muted font-medium">
                  No video selected
                </p>
                <p className="text-sm text-cinema-text-dim mt-1">
                  Pick a video from the library to start watching
                </p>
              </div>
            </div>
          )}

          {/* Mobile: horizontal video list */}
          <div className="lg:hidden mt-3">
            <div className="flex gap-2 overflow-x-auto pb-2">
              {videos
                .filter((v) => v.status === "ready")
                .map((video) => (
                  <button
                    key={video.id}
                    onClick={() => handleSelectVideo(video.id)}
                    className={`flex-shrink-0 w-28 rounded-lg overflow-hidden border transition-all ${
                      currentVideoId === video.id
                        ? "border-cinema-accent-red"
                        : "border-cinema-border"
                    }`}
                  >
                    <div className="aspect-video bg-cinema-surface relative">
                      {video.thumbnail_url && (
                        <img
                          src={video.thumbnail_url}
                          alt={video.title}
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <p className="text-xs p-1 truncate text-cinema-text-muted">
                      {video.title}
                    </p>
                  </button>
                ))}
            </div>
          </div>
        </div>

        {/* Right sidebar: participants */}
        <div className="hidden md:flex w-52 xl:w-60 flex-shrink-0 p-3 pl-0">
          <ParticipantsPanel participants={participants} />
        </div>
      </div>
    </div>
  );
}
