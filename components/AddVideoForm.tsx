"use client";

import { useState } from "react";
import { Download, Link } from "lucide-react";
import { useGlobalToast } from "./ToastContainer";
import { useUser } from "@/hooks/useUser";

interface AddVideoFormProps {
  onVideoAdded?: (videoId: string) => void;
}

export function AddVideoForm({ onVideoAdded }: AddVideoFormProps) {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const { addToast } = useGlobalToast();
  const { user } = useUser();

  const isValidUrl = (str: string) => {
    try {
      new URL(str);
      return true;
    } catch {
      return false;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;

    if (!isValidUrl(url.trim())) {
      addToast("Please enter a valid URL", "error");
      return;
    }

    if (!user) {
      addToast("Please sign in first", "error");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/download/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim() }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to start download");
      }

      addToast("Download started! Video will appear when ready.", "success");
      setUrl("");
      onVideoAdded?.(data.video_id);
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : "Failed to start download",
        "error"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="w-full">
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex-1 relative">
          <Link className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-cinema-text-dim" />
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Paste a video URL from YouTube, Telegram, or any site..."
            className="w-full bg-cinema-card border border-cinema-border rounded-xl pl-10 pr-4 py-3 text-cinema-text-primary placeholder-cinema-text-dim text-sm focus:outline-none focus:border-cinema-accent-red transition-colors"
            disabled={loading}
          />
        </div>
        <button
          type="submit"
          disabled={loading || !url.trim()}
          className="flex items-center justify-center gap-2 px-6 py-3 bg-cinema-accent-red hover:bg-cinema-accent-red-hover disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium rounded-xl transition-colors text-sm whitespace-nowrap"
        >
          {loading ? (
            <>
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Starting...
            </>
          ) : (
            <>
              <Download className="w-4 h-4" />
              Download
            </>
          )}
        </button>
      </div>
      <p className="text-xs text-cinema-text-dim mt-2">
        Supports YouTube, Telegram public posts, and most video sites
      </p>
    </form>
  );
}
