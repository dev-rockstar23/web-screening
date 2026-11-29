"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertCircle } from "lucide-react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="min-h-screen bg-cinema-bg flex flex-col items-center justify-center p-4 text-center">
      <div className="w-16 h-16 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center justify-center mb-6">
        <AlertCircle className="w-8 h-8 text-red-500" />
      </div>
      <h2 className="text-xl font-semibold text-cinema-text-primary mb-2">
        Something went wrong
      </h2>
      <p className="text-cinema-text-muted mb-8 max-w-xs text-sm">
        {error.message || "An unexpected error occurred."}
      </p>
      <div className="flex gap-3">
        <button
          onClick={reset}
          className="px-6 py-3 bg-cinema-accent-red hover:bg-cinema-accent-red-hover text-white font-medium rounded-xl transition-colors"
        >
          Try again
        </button>
        <Link
          href="/library"
          className="px-6 py-3 bg-cinema-card border border-cinema-border hover:border-cinema-border text-cinema-text-muted hover:text-cinema-text-primary font-medium rounded-xl transition-colors"
        >
          Go to Library
        </Link>
      </div>
    </div>
  );
}
