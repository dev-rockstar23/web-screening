import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function DELETE(req: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { videoId } = body;

    if (!videoId) {
      return NextResponse.json({ error: "videoId required" }, { status: 400 });
    }

    const admin = createAdminClient();

    // Fetch video for storage paths
    const { data: video } = await admin
      .from("videos")
      .select("storage_path, subtitles")
      .eq("id", videoId)
      .single();

    if (video) {
      const folder = `videos/${videoId}`;

      // Delete main video file
      if (video.storage_path) {
        await admin.storage.from("videos").remove([video.storage_path]);
      }

      // Delete subtitle files from subs subfolder
      const { data: subFiles } = await admin.storage
        .from("videos")
        .list(`${folder}/subs`);

      if (subFiles && subFiles.length > 0) {
        const subPaths = subFiles.map((f) => `${folder}/subs/${f.name}`);
        await admin.storage.from("videos").remove(subPaths);
      }

      // Delete anything else in the video folder
      const { data: rootFiles } = await admin.storage
        .from("videos")
        .list(folder);

      if (rootFiles && rootFiles.length > 0) {
        const rootPaths = rootFiles
          .filter((f) => f.name !== "subs")
          .map((f) => `${folder}/${f.name}`);
        if (rootPaths.length > 0) {
          await admin.storage.from("videos").remove(rootPaths);
        }
      }
    }

    // Delete the DB record (cascades to download_jobs)
    const { error } = await admin.from("videos").delete().eq("id", videoId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal error" },
      { status: 500 }
    );
  }
}
