import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(req: NextRequest) {
  try {
    const { username } = await req.json();

    if (!username || typeof username !== "string") {
      return NextResponse.json({ error: "Username required" }, { status: 400 });
    }

    const trimmed = username.trim();

    // Validate username
    if (trimmed.length < 2 || trimmed.length > 24) {
      return NextResponse.json(
        { error: "Username must be 2-24 characters" },
        { status: 400 }
      );
    }
    if (!/^[a-zA-Z0-9_]+$/.test(trimmed)) {
      return NextResponse.json(
        { error: "Username can only contain letters, numbers, and underscores" },
        { status: 400 }
      );
    }

    const admin = createAdminClient();

    // Create anonymous user using admin API (bypasses CAPTCHA)
    const { data: userData, error: createError } =
      await admin.auth.admin.createUser({
        user_metadata: { username: trimmed },
        email_confirm: true,
      });

    if (createError || !userData.user) {
      return NextResponse.json(
        { error: createError?.message ?? "Failed to create user" },
        { status: 500 }
      );
    }

    const user = userData.user;

    // Upsert into public.users table
    await admin
      .from("users")
      .upsert({ id: user.id, username: trimmed }, { onConflict: "id" });

    // Generate a session for this user
    const { data: sessionData, error: sessionError } =
      await admin.auth.admin.generateLink({
        type: "magiclink",
        email: `${user.id}@cinesync.internal`,
      });

    if (sessionError) {
      // Fallback: return user id and let client sign in differently
    }

    return NextResponse.json({
      userId: user.id,
      username: trimmed,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal error" },
      { status: 500 }
    );
  }
}
