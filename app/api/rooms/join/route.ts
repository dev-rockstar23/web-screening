import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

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

    const normalizedCode = code.trim().toUpperCase();

    // Look up room by code
    const { data: room, error: roomErr } = await supabase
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

    // Upsert member (safe to call multiple times)
    await supabase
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
