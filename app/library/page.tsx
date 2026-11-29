import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { LibraryClient } from "./LibraryClient";
import type { Video } from "@/types/database";

export default async function LibraryPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !user.user_metadata?.username) {
    redirect("/");
  }

  const { data: videos } = await supabase
    .from("videos")
    .select("*")
    .order("created_at", { ascending: false });

  return (
    <LibraryClient
      initialVideos={(videos as Video[]) ?? []}
      username={user.user_metadata.username}
    />
  );
}
