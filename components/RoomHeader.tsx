"use client";

import { Copy, RefreshCw, Users, ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { Room } from "@/types/database";
import { useGlobalToast } from "./ToastContainer";

interface RoomHeaderProps {
  room: Room;
  participantCount: number;
  onSyncNow?: () => void;
}

export function RoomHeader({ room, participantCount, onSyncNow }: RoomHeaderProps) {
  const { addToast } = useGlobalToast();

  const copyLink = async () => {
    const url = `${window.location.origin}/rooms?join=${room.code}`;
    try {
      await navigator.clipboard.writeText(url);
      addToast("Room link copied!", "success");
    } catch {
      addToast("Could not copy link", "error");
    }
  };

  return (
    <div className="bg-cinema-surface border-b border-cinema-border px-4 py-3 flex items-center gap-3 flex-shrink-0">
      <Link
        href="/rooms"
        className="p-1.5 text-cinema-text-dim hover:text-cinema-text-muted transition-colors rounded-lg hover:bg-cinema-card"
      >
        <ArrowLeft className="w-4 h-4" />
      </Link>

      <div className="flex-1 min-w-0">
        <h1 className="text-cinema-text-primary font-semibold truncate">
          {room.name}
        </h1>
      </div>

      <div className="flex items-center gap-2">
        {/* Participant count */}
        <div className="flex items-center gap-1.5 bg-cinema-card border border-cinema-border rounded-lg px-3 py-1.5">
          <Users className="w-3.5 h-3.5 text-cinema-accent-gold" />
          <span className="text-xs text-cinema-text-muted font-medium">
            {participantCount} watching
          </span>
        </div>

        {/* Room code + copy */}
        <div className="flex items-center gap-1 bg-cinema-card border border-cinema-border rounded-lg px-3 py-1.5">
          <span className="text-xs text-cinema-text-dim">Code:</span>
          <span className="text-xs font-mono font-bold text-cinema-accent-gold tracking-widest">
            {room.code}
          </span>
          <button
            onClick={copyLink}
            className="ml-1 text-cinema-text-dim hover:text-cinema-text-muted transition-colors"
            title="Copy invite link"
          >
            <Copy className="w-3 h-3" />
          </button>
        </div>

        {/* Sync Now */}
        {onSyncNow && (
          <button
            onClick={onSyncNow}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-cinema-card border border-cinema-border hover:border-cinema-accent-red/40 text-cinema-text-muted hover:text-cinema-text-primary text-xs rounded-lg transition-all"
            title="Force sync all participants"
          >
            <RefreshCw className="w-3 h-3" />
            <span className="hidden sm:inline">Sync</span>
          </button>
        )}
      </div>
    </div>
  );
}
