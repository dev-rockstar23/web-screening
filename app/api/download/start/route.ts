import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { url } = body;

    if (!url || typeof url !== "string") {
      return NextResponse.json({ error: "URL is required" }, { status: 400 });
    }

    // Validate URL format
    try {
      new URL(url);
    } catch {
      return NextResponse.json({ error: "Invalid URL format" }, { status: 400 });
    }

    const admin = createAdminClient();

    // Ensure user exists in public.users before FK insert
    const username = user.user_metadata?.username ?? `user_${user.id.slice(0, 8)}`;
    await admin
      .from("users")
      .upsert({ id: user.id, username }, { onConflict: "id" });

    // Create video record
    const { data: video, error: vErr } = await admin
      .from("videos")
      .insert({
        url_source: url,
        title: "Downloading...",
        status: "queued",
        created_by: user.id,
      })
      .select()
      .single();

    if (vErr || !video) {
      return NextResponse.json(
        { error: vErr?.message ?? "Failed to create video record" },
        { status: 500 }
      );
    }

    // Create job record
    const { data: job, error: jErr } = await admin
      .from("download_jobs")
      .insert({ video_id: video.id, status: "pending", progress: 0 })
      .select()
      .single();

    if (jErr || !job) {
      await admin.from("videos").delete().eq("id", video.id);
      return NextResponse.json(
        { error: jErr?.message ?? "Failed to create job record" },
        { status: 500 }
      );
    }

    // Call Render worker
    const workerUrl = process.env.RENDER_WORKER_URL;
    const workerSecret = process.env.RENDER_WORKER_SECRET;

    if (!workerUrl || !workerSecret) {
      // Worker not configured — update status to error
      await admin
        .from("videos")
        .update({
          status: "error",
          error_msg:
            "Download worker not configured. Set RENDER_WORKER_URL and RENDER_WORKER_SECRET.",
        })
        .eq("id", video.id);

      return NextResponse.json(
        { error: "Worker not configured" },
        { status: 503 }
      );
    }

    try {
      const workerRes = await fetch(`${workerUrl}/jobs`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${workerSecret}`,
        },
        body: JSON.stringify({
          video_url: url,
          video_id: video.id,
          job_id: job.id,
        }),
      });

      if (!workerRes.ok) {
        const errText = await workerRes.text();
        await admin
          .from("videos")
          .update({
            status: "error",
            error_msg: `Worker error: ${errText}`,
          })
          .eq("id", video.id);

        return NextResponse.json(
          { error: "Worker returned an error" },
          { status: 500 }
        );
      }
    } catch {
      await admin
        .from("videos")
        .update({
          status: "error",
          error_msg: "Could not reach download worker. Is Render deployed?",
        })
        .eq("id", video.id);

      return NextResponse.json(
        { error: "Could not reach worker" },
        { status: 503 }
      );
    }

    return NextResponse.json({ video_id: video.id, job_id: job.id });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal error" },
      { status: 500 }
    );
  }
}
