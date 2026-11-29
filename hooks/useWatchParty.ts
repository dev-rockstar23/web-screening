"use client";

import { useEffect, useRef, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { SEEK_THRESHOLD_SECONDS, SYNC_INTERVAL_MS } from "@/lib/constants";

export type PlaybackAction = "play" | "pause" | "seek" | "sync" | "video_change";

export interface PlaybackEvent {
  action: PlaybackAction;
  timestamp: number;
  userId: string;
  videoId?: string;
  requestSync?: boolean;
}

export function useWatchParty(
  roomId: string,
  videoRef: React.RefObject<HTMLVideoElement | null>,
  userId: string,
  onVideoChange?: (videoId: string) => void
) {
  const channelRef = useRef<RealtimeChannel | null>(null);
  const isRemoteAction = useRef(false);

  useEffect(() => {
    if (!roomId || !userId) return;

    const supabase = createClient();
    const channel = supabase.channel(`watch-party:${roomId}`, {
      config: { broadcast: { self: false } },
    });

    channel
      .on(
        "broadcast",
        { event: "playback" },
        ({ payload }: { payload: PlaybackEvent }) => {
          const video = videoRef.current;
          if (!video) return;

          isRemoteAction.current = true;

          if (payload.action === "sync") {
            if (
              Math.abs(video.currentTime - payload.timestamp) >
              SEEK_THRESHOLD_SECONDS
            ) {
              video.currentTime = payload.timestamp;
            }
          }

          if (payload.action === "seek") {
            if (
              Math.abs(video.currentTime - payload.timestamp) >
              SEEK_THRESHOLD_SECONDS
            ) {
              video.currentTime = payload.timestamp;
            }
          }

          if (payload.action === "play") {
            if (
              Math.abs(video.currentTime - payload.timestamp) >
              SEEK_THRESHOLD_SECONDS
            ) {
              video.currentTime = payload.timestamp;
            }
            video.play().catch(() => {});
          }

          if (payload.action === "pause") {
            if (
              Math.abs(video.currentTime - payload.timestamp) >
              SEEK_THRESHOLD_SECONDS
            ) {
              video.currentTime = payload.timestamp;
            }
            video.pause();
          }

          if (
            payload.action === "video_change" &&
            payload.videoId &&
            onVideoChange
          ) {
            onVideoChange(payload.videoId);
          }

          setTimeout(() => {
            isRemoteAction.current = false;
          }, 200);
        }
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          // Request sync from anyone already in the room
          channel.send({
            type: "broadcast",
            event: "playback",
            payload: {
              action: "sync",
              timestamp: 0,
              userId,
              requestSync: true,
            } as PlaybackEvent,
          });
        }
      });

    channelRef.current = channel;

    // Periodic sync heartbeat
    const syncInterval = setInterval(() => {
      const video = videoRef.current;
      if (video && !video.paused && !isRemoteAction.current) {
        channel.send({
          type: "broadcast",
          event: "playback",
          payload: {
            action: "sync",
            timestamp: video.currentTime,
            userId,
          } as PlaybackEvent,
        });
      }
    }, SYNC_INTERVAL_MS);

    return () => {
      clearInterval(syncInterval);
      supabase.removeChannel(channel);
    };
  }, [roomId, userId]); // eslint-disable-line react-hooks/exhaustive-deps

  const broadcastPlayback = useCallback(
    async (action: PlaybackAction, videoId?: string) => {
      const channel = channelRef.current;
      const video = videoRef.current;
      if (!channel || !video) return;
      if (isRemoteAction.current) return;

      await channel.send({
        type: "broadcast",
        event: "playback",
        payload: {
          action,
          timestamp: video.currentTime,
          userId,
          videoId,
        } as PlaybackEvent,
      });
    },
    [userId] // eslint-disable-line react-hooks/exhaustive-deps
  );

  const broadcastVideoChange = useCallback(
    async (videoId: string) => {
      const channel = channelRef.current;
      const video = videoRef.current;
      if (!channel) return;

      await channel.send({
        type: "broadcast",
        event: "playback",
        payload: {
          action: "video_change",
          timestamp: video?.currentTime ?? 0,
          userId,
          videoId,
        } as PlaybackEvent,
      });
    },
    [userId] // eslint-disable-line react-hooks/exhaustive-deps
  );

  return { broadcastPlayback, broadcastVideoChange, channelRef, isRemoteAction };
}
