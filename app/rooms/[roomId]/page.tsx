import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { redirect } from "next/navigation";
import { WatchPartyClient } from "@/components/WatchPartyClient";
import type { SubtitleTrack, Video } from "@/types/database";
import { SIGNED_URL_EXPIRY_SECONDS } from "@/lib/constants";

interface RoomPageProps {
  params: Promise<{ roomId: string }>;
}

export default async function RoomPage({ params }: RoomPageProps) {
  const { roomId } = await params;
  const supabase = await createClient();
  const admin = createAdminClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !user.user_metadata?.username) {
    redirect("/");
  }

  // Use admin client for all DB reads to bypass RLS
  const { data: room } = await admin
    .from("rooms")
    .select("*")
    .eq("id", roomId)
    .single();

  if (!room) {
    redirect("/rooms");
  }

  // Ensure user exists in public.users
  const username = user.user_metadata.username;
  await admin
    .from("users")
    .upsert({ id: user.id, username }, { onConflict: "id" });

  // Auto-join room if not already a member
  await admin
    .from("room_members")
    .upsert(
      { room_id: roomId, user_id: user.id },
      { onConflict: "room_id,user_id" }
    );

  // Fetch all videos
  const { data: videos } = await admin
    .from("videos")
    .select("*")
    .order("created_at", { ascending: false });

  // Generate signed URLs for current video
  let initialVideoUrl: string | null = null;
  let initialSubtitles: SubtitleTrack[] = [];

  if (room.current_video_id) {
    const currentVideo = (videos as Video[])?.find(
      (v) => v.id === room.current_video_id
    );

    if (currentVideo?.storage_path) {
      const { data } = await admin.storage
        .from("videos")
        .createSignedUrl(currentVideo.storage_path, SIGNED_URL_EXPIRY_SECONDS);
      initialVideoUrl = data?.signedUrl ?? null;
    }

    if (currentVideo?.subtitles && Array.isArray(currentVideo.subtitles)) {
      for (const sub of currentVideo.subtitles as SubtitleTrack[]) {
        const { data } = await admin.storage
          .from("videos")
          .createSignedUrl(sub.path, SIGNED_URL_EXPIRY_SECONDS);
        if (data?.signedUrl) {
          initialSubtitles.push({ ...sub, url: data.signedUrl });
        }
      }
    }
  }

  return (
    <WatchPartyClient
      room={room}
      videos={(videos as Video[]) ?? []}
      userId={user.id}
      username={username}
      initialVideoUrl={initialVideoUrl}
      initialSubtitles={initialSubtitles}
    />
  );
}
