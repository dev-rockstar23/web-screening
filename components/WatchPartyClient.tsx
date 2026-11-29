"use client";

import { useRef, useState, useCallback } from "react";
import type { Room, Video, SubtitleTrack } from "@/types/database";
import { VideoPlayer } from "./VideoPlayer";
import { ParticipantsPanel } from "./ParticipantsPanel";
import { VideoPickerPanel } from "./VideoPickerPanel";
import { RoomHeader } from "./RoomHeader";
import { useWatchParty } from "@/hooks/useWatchParty";
import { usePresence } from "@/hooks/usePresence";
import { useGlobalToast } from "./ToastContainer";
import { Film, Users, List, ChevronDown, ChevronUp } from "lucide-react";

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

  const [currentVideoId, setCurrentVideoId] = useState<string | null>(room.current_video_id);
  const [videoSrc, setVideoSrc] = useState<string | null>(initialVideoUrl ?? null);
  const [subtitles, setSubtitles] = useState<SubtitleTrack[]>(initialSubtitles);

  // Mobile panel visibility
  const [showParticipants, setShowParticipants] = useState(false);
  const [showPicker, setShowPicker] = useState(false);

  const handleVideoChange = useCallback(async (videoId: string) => {
    setCurrentVideoId(videoId);
    setShowPicker(false);
    try {
      const res = await fetch(`/api/videos/signed-url?videoId=${videoId}`);
      if (res.ok) {
        const data = await res.json();
        setVideoSrc(data.videoUrl);
        setSubtitles(data.subtitles ?? []);
        if (videoRef.current) {
          videoRef.current.currentTime = 0;
          videoRef.current.pause();
        }
      }
    } catch {
      addToast("Failed to load video", "error");
    }
  }, [addToast]);

  const { broadcastPlayback, broadcastVideoChange } = useWatchParty(
    room.id, videoRef, userId, handleVideoChange
  );

  const { participants } = usePresence(room.id, userId, username);

  const handleSelectVideo = async (videoId: string) => {
    await fetch(`/api/rooms/${room.id}/video`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ videoId }),
    });
    await handleVideoChange(videoId);
    await broadcastVideoChange(videoId);
    addToast("Video changed for everyone", "info");
  };

  const handleSyncNow = async () => {
    if (videoRef.current) {
      await broadcastPlayback("sync");
      addToast("Synced!", "success");
    }
  };

  const currentVideo = videos.find((v) => v.id === currentVideoId);

  return (
    <div
      className="flex flex-col bg-[#0a0a0a]"
      style={{ height: "100dvh" }}
    >
      {/* Header */}
      <RoomHeader
        room={room}
        participantCount={participants.length}
        onSyncNow={handleSyncNow}
      />

      {/* Main layout */}
      <div className="flex flex-1 overflow-hidden">

        {/* ── Desktop left sidebar: video picker ── */}
        <div className="hidden lg:flex w-56 xl:w-64 flex-shrink-0 p-3 pr-0">
          <VideoPickerPanel
            videos={videos}
            currentVideoId={currentVideoId}
            onSelect={handleSelectVideo}
          />
        </div>

        {/* ── Center: video player ── */}
        <div className="flex-1 flex flex-col p-2 sm:p-3 min-w-0 overflow-hidden">
          {videoSrc ? (
            <VideoPlayer
              src={videoSrc}
              title={currentVideo?.title}
              subtitles={subtitles}
              onPlay={() => broadcastPlayback("play")}
              onPause={() => broadcastPlayback("pause")}
              onSeeked={() => broadcastPlayback("seek")}
              videoRef={videoRef}
              isWatchParty
            />
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl gap-3 min-h-[200px]">
              <div className="w-14 h-14 rounded-full bg-[#141414] flex items-center justify-center">
                <Film className="w-7 h-7 text-[#6b7280]" />
              </div>
              <div className="text-center px-4">
                <p className="text-[#9ca3af] font-medium text-sm">No video selected</p>
                <p className="text-xs text-[#6b7280] mt-1">
                  Tap the video list below to pick one
                </p>
              </div>
            </div>
          )}

          {/* ── Mobile action bar ── */}
          <div className="lg:hidden mt-2 flex gap-2">
            <button
              onClick={() => { setShowPicker((v) => !v); setShowParticipants(false); }}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl text-xs text-[#9ca3af] active:bg-[#2a2a2a]"
            >
              <List className="w-4 h-4" />
              Videos
              {showPicker ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>
            <button
              onClick={() => { setShowParticipants((v) => !v); setShowPicker(false); }}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl text-xs text-[#9ca3af] active:bg-[#2a2a2a]"
            >
              <Users className="w-4 h-4" />
              Watching ({participants.length})
              {showParticipants ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>
          </div>

          {/* ── Mobile video picker panel ── */}
          {showPicker && (
            <div className="lg:hidden mt-2 h-56 flex-shrink-0">
              <VideoPickerPanel
                videos={videos}
                currentVideoId={currentVideoId}
                onSelect={handleSelectVideo}
              />
            </div>
          )}

          {/* ── Mobile participants panel ── */}
          {showParticipants && (
            <div className="lg:hidden mt-2 h-48 flex-shrink-0">
              <ParticipantsPanel participants={participants} />
            </div>
          )}
        </div>

        {/* ── Desktop right sidebar: participants ── */}
        <div className="hidden lg:flex w-52 xl:w-60 flex-shrink-0 p-3 pl-0">
          <ParticipantsPanel participants={participants} />
        </div>
      </div>
    </div>
  );
}
