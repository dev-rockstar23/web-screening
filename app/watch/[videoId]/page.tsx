import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { redirect } from "next/navigation";
import Link from "next/link";
import { VideoPlayer } from "@/components/VideoPlayer";
import { Navbar } from "@/components/Navbar";
import { ArrowLeft, Users } from "lucide-react";
import type { SubtitleTrack } from "@/types/database";
import { SIGNED_URL_EXPIRY_SECONDS } from "@/lib/constants";

interface WatchPageProps {
  params: Promise<{ videoId: string }>;
}

export default async function WatchPage({ params }: WatchPageProps) {
  const { videoId } = await params;
  const supabase = await createClient();
  const admin = createAdminClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !user.user_metadata?.username) {
    redirect("/");
  }

  const { data: video } = await supabase
    .from("videos")
    .select("*")
    .eq("id", videoId)
    .eq("status", "ready")
    .single();

  if (!video) {
    redirect("/library");
  }

  // Generate signed URL for video
  let videoUrl: string | null = null;
  const signedSubtitles: SubtitleTrack[] = [];

  if (video.storage_path) {
    const { data } = await admin.storage
      .from("videos")
      .createSignedUrl(video.storage_path, SIGNED_URL_EXPIRY_SECONDS);
    videoUrl = data?.signedUrl ?? null;
  }

  // Generate signed URLs for subtitles
  if (video.subtitles && Array.isArray(video.subtitles)) {
    for (const sub of video.subtitles as SubtitleTrack[]) {
      const { data } = await admin.storage
        .from("videos")
        .createSignedUrl(sub.path, SIGNED_URL_EXPIRY_SECONDS);
      if (data?.signedUrl) {
        signedSubtitles.push({ ...sub, url: data.signedUrl });
      }
    }
  }

  if (!videoUrl) {
    redirect("/library");
  }

  return (
    <>
      <Navbar />
      <main className="pt-16 min-h-screen bg-cinema-bg">
        <div className="max-w-5xl mx-auto px-4 py-6">
          {/* Back + title */}
          <div className="flex items-center gap-3 mb-4">
            <Link
              href="/library"
              className="p-2 text-cinema-text-dim hover:text-cinema-text-muted transition-colors rounded-lg hover:bg-cinema-card"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <h1 className="text-lg font-semibold text-cinema-text-primary truncate flex-1">
              {video.title}
            </h1>
            <Link
              href="/rooms"
              className="flex items-center gap-2 px-4 py-2 bg-cinema-card border border-cinema-border hover:border-cinema-accent-red/40 text-cinema-text-muted hover:text-cinema-text-primary text-sm rounded-xl transition-all"
            >
              <Users className="w-4 h-4" />
              <span>Watch in a room</span>
            </Link>
          </div>

          {/* Player */}
          <VideoPlayer
            src={videoUrl}
            title={video.title}
            subtitles={signedSubtitles}
          />
        </div>
      </main>
    </>
  );
}
