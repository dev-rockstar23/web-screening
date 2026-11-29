import Link from "next/link";
import { Film } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-cinema-bg flex flex-col items-center justify-center p-4 text-center">
      <div className="w-16 h-16 bg-cinema-card border border-cinema-border rounded-2xl flex items-center justify-center mb-6">
        <Film className="w-8 h-8 text-cinema-text-dim" />
      </div>
      <h1 className="text-6xl font-bold text-cinema-accent-red mb-2">404</h1>
      <h2 className="text-xl font-semibold text-cinema-text-primary mb-2">
        Page not found
      </h2>
      <p className="text-cinema-text-muted mb-8 max-w-xs">
        This scene doesn&apos;t exist. Head back to the library.
      </p>
      <Link
        href="/library"
        className="px-6 py-3 bg-cinema-accent-red hover:bg-cinema-accent-red-hover text-white font-medium rounded-xl transition-colors"
      >
        Back to Library
      </Link>
    </div>
  );
}
