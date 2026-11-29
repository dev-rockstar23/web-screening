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
    const { code } = body;

    if (!code || typeof code !== "string") {
      return NextResponse.json({ error: "Room code required" }, { status: 400 });
    }

    const admin = createAdminClient();

    // Ensure user exists in public.users before any FK operation
    const username = user.user_metadata?.username ?? `user_${user.id.slice(0, 8)}`;
    await admin
      .from("users")
      .upsert({ id: user.id, username }, { onConflict: "id" });

    const normalizedCode = code.trim().toUpperCase();

    // Look up room by code
    const { data: room, error: roomErr } = await admin
      .from("rooms")
      .select("*")
      .eq("code", normalizedCode)
      .single();

    if (roomErr || !room) {
      return NextResponse.json(
        { error: "Room not found. Check the code and try again." },
        { status: 404 }
      );
    }

    // Upsert member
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
