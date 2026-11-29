import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { SubtitleTrack } from "@/types/database";
import { SIGNED_URL_EXPIRY_SECONDS } from "@/lib/constants";

export async function GET(req: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const videoId = req.nextUrl.searchParams.get("videoId");
    if (!videoId) {
      return NextResponse.json({ error: "videoId required" }, { status: 400 });
    }

    const admin = createAdminClient();

    const { data: video } = await admin
      .from("videos")
      .select("storage_path, subtitles")
      .eq("id", videoId)
      .eq("status", "ready")
      .single();

    if (!video || !video.storage_path) {
      return NextResponse.json({ error: "Video not found" }, { status: 404 });
    }

    // Signed URL for main video
    const { data: videoUrlData } = await admin.storage
      .from("videos")
      .createSignedUrl(video.storage_path, SIGNED_URL_EXPIRY_SECONDS);

    if (!videoUrlData?.signedUrl) {
      return NextResponse.json(
        { error: "Failed to generate signed URL" },
        { status: 500 }
      );
    }

    // Signed URLs for subtitles
    const signedSubtitles: SubtitleTrack[] = [];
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

    return NextResponse.json({
      videoUrl: videoUrlData.signedUrl,
      subtitles: signedSubtitles,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal error" },
      { status: 500 }
    );
  }
}
