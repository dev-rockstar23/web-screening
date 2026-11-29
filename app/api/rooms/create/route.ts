import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { generateRoomCode } from "@/lib/room-code";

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
    const { name } = body;

    if (!name || typeof name !== "string" || !name.trim()) {
      return NextResponse.json(
        { error: "Room name is required" },
        { status: 400 }
      );
    }

    const admin = createAdminClient();

    // Ensure user exists in public.users (upsert to be safe)
    const username = user.user_metadata?.username ?? `user_${user.id.slice(0, 8)}`;
    await admin
      .from("users")
      .upsert({ id: user.id, username }, { onConflict: "id" });

    // Generate unique room code (retry up to 10 times)
    let code = generateRoomCode();
    for (let i = 0; i < 10; i++) {
      const { data: existing } = await admin
        .from("rooms")
        .select("id")
        .eq("code", code)
        .single();
      if (!existing) break;
      code = generateRoomCode();
    }

    // Create room
    const { data: room, error: roomErr } = await admin
      .from("rooms")
      .insert({
        name: name.trim(),
        code,
        host_user_id: user.id,
      })
      .select()
      .single();

    if (roomErr || !room) {
      return NextResponse.json(
        { error: roomErr?.message ?? "Failed to create room" },
        { status: 500 }
      );
    }

    // Add creator as first member
    await admin
      .from("room_members")
      .upsert(
        { room_id: room.id, user_id: user.id },
        { onConflict: "room_id,user_id" }
      );

    return NextResponse.json({ room });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal error" },
      { status: 500 }
    );
  }
}
