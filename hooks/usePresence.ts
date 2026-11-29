"use client";

import { useEffect, useState, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import type { RealtimeChannel } from "@supabase/supabase-js";

export interface Participant {
  userId: string;
  username: string;
  joinedAt: string;
}

export function usePresence(
  roomId: string,
  userId: string,
  username: string
) {
  const [participants, setParticipants] = useState<Participant[]>([]);
  const channelRef = useRef<RealtimeChannel | null>(null);

  useEffect(() => {
    if (!roomId || !userId || !username) return;

    const supabase = createClient();
    const channel = supabase.channel(`presence:${roomId}`, {
      config: { presence: { key: userId } },
    });

    channel
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState<Participant>();
        const all = Object.values(state).flat();
        setParticipants(all);
      })
      .on("presence", { event: "join" }, ({ newPresences }) => {
        setParticipants((prev) => {
          const newOnes = (newPresences as unknown as Participant[]).filter(
            (n) => !prev.find((p) => p.userId === n.userId)
          );
          return [...prev, ...newOnes];
        });
      })
      .on("presence", { event: "leave" }, ({ leftPresences }) => {
        setParticipants((prev) =>
          prev.filter(
            (p) => !(leftPresences as unknown as Participant[]).find((l) => l.userId === p.userId)
          )
        );
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await channel.track({
            userId,
            username,
            joinedAt: new Date().toISOString(),
          });
        }
      });

    channelRef.current = channel;

    return () => {
      channel.untrack();
      supabase.removeChannel(channel);
    };
  }, [roomId, userId, username]);

  return { participants };
}
