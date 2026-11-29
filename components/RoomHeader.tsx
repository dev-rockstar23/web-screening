"use client";

import { Copy, RefreshCw, ArrowLeft } from "lucide-react";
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
    <div className="bg-[#141414] border-b border-[#2a2a2a] px-3 py-2 flex items-center gap-2 flex-shrink-0 safe-top">
      <Link
        href="/rooms"
        className="p-2 text-[#6b7280] active:text-[#9ca3af] rounded-lg flex-shrink-0"
      >
        <ArrowLeft className="w-4 h-4" />
      </Link>

      <h1 className="text-white font-semibold truncate flex-1 text-sm sm:text-base">
        {room.name}
      </h1>

      {/* Participant count — always visible */}
      <span className="text-xs text-[#9ca3af] flex-shrink-0">
        👥 {participantCount}
      </span>

      {/* Room code + copy */}
      <button
        onClick={copyLink}
        className="flex items-center gap-1.5 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg px-2.5 py-1.5 active:bg-[#2a2a2a] flex-shrink-0"
      >
        <span className="text-xs font-mono font-bold text-[#f5c518] tracking-widest">
          {room.code}
        </span>
        <Copy className="w-3 h-3 text-[#6b7280]" />
      </button>

      {/* Sync button */}
      {onSyncNow && (
        <button
          onClick={onSyncNow}
          className="p-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg text-[#9ca3af] active:bg-[#2a2a2a] flex-shrink-0"
          title="Sync all"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}
