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

  // Fetch room
  const { data: room } = await supabase
    .from("rooms")
    .select("*")
    .eq("id", roomId)
    .single();

  if (!room) {
    redirect("/rooms");
  }

  // Check membership — if not a member, try to join automatically
  const { data: membership } = await supabase
    .from("room_members")
    .select("*")
    .eq("room_id", roomId)
    .eq("user_id", user.id)
    .single();

  if (!membership) {
    // Auto-join the room
    await supabase.from("room_members").upsert(
      { room_id: roomId, user_id: user.id },
      { onConflict: "room_id,user_id" }
    );
  }

  // Fetch all videos
  const { data: videos } = await supabase
    .from("videos")
    .select("*")
    .order("created_at", { ascending: false });

  // If room has a current video, generate signed URLs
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
      username={user.user_metadata.username}
      initialVideoUrl={initialVideoUrl}
      initialSubtitles={initialSubtitles}
    />
  );
}
