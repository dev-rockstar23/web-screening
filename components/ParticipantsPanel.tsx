"use client";

import { Users } from "lucide-react";
import type { Participant } from "@/hooks/usePresence";
import { UserAvatar } from "./UserAvatar";

interface ParticipantsPanelProps {
  participants: Participant[];
}

export function ParticipantsPanel({ participants }: ParticipantsPanelProps) {
  return (
    <div className="bg-cinema-card border border-cinema-border rounded-xl overflow-hidden h-full flex flex-col">
      {/* Header */}
      <div className="px-4 py-3 border-b border-cinema-border flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-cinema-accent-gold" />
          <h3 className="text-sm font-semibold text-cinema-text-primary">
            Watching Now
          </h3>
        </div>
        <span className="text-xs bg-cinema-accent-red text-white px-2 py-0.5 rounded-full font-medium">
          {participants.length}
        </span>
      </div>

      {/* Participants list */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {participants.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <Users className="w-8 h-8 text-cinema-text-dim mb-2" />
            <p className="text-xs text-cinema-text-dim">Just you so far...</p>
            <p className="text-xs text-cinema-text-dim">Share the room code!</p>
          </div>
        ) : (
          participants.map((p) => (
            <div
              key={p.userId}
              className="flex items-center gap-2.5 px-2 py-2 rounded-lg hover:bg-cinema-surface transition-colors"
            >
              <div className="relative">
                <UserAvatar username={p.username} size="sm" />
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-green-500 rounded-full border border-cinema-card" />
              </div>
              <span className="text-sm text-cinema-text-primary truncate">
                {p.username}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
