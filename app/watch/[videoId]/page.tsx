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

  // Use admin client to bypass RLS
  const { data: video } = await admin
    .from("videos")
    .select("*")
    .eq("id", videoId)
    .eq("status", "ready")
    .single();

  if (!video) {
    redirect("/library");
  }

  let videoUrl: string | null = null;
  const signedSubtitles: SubtitleTrack[] = [];

  if (video.storage_path) {
    const { data } = await admin.storage
      .from("videos")
      .createSignedUrl(video.storage_path, SIGNED_URL_EXPIRY_SECONDS);
    videoUrl = data?.signedUrl ?? null;
  }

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
      <main className="pt-14 md:pt-16 pb-bottom-nav md:pb-0 min-h-screen bg-[#0a0a0a]">
        <div className="max-w-5xl mx-auto px-3 sm:px-4 py-4 sm:py-6">
          <div className="flex items-center gap-3 mb-4">
            <Link
              href="/library"
              className="p-2 text-[#6b7280] active:text-[#9ca3af] rounded-lg"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <h1 className="text-base sm:text-lg font-semibold text-white truncate flex-1">
              {video.title}
            </h1>
            <Link
              href="/rooms"
              className="flex items-center gap-1.5 px-3 py-2 bg-[#1a1a1a] border border-[#2a2a2a] text-[#9ca3af] text-xs rounded-xl"
            >
              <Users className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Watch in room</span>
            </Link>
          </div>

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
