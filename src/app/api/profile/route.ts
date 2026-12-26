import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";

export async function GET() {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Sign in to view your profile." }, { status: 401 });
    const { data, error } = await supabase.from("profiles")
      .select("id, username, display_name, bio, profile_image, accepting_letters")
      .eq("id", user.id).maybeSingle();
    if (error) throw error;
    if (!data) return NextResponse.json({ error: "Profile was not created. Apply supabase-schema.sql and retry registration." }, { status: 404 });
    return NextResponse.json({ profile: data }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to load profile." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const input: unknown = await request.json();
    if (!input || typeof input !== "object") return NextResponse.json({ error: "Invalid profile data." }, { status: 400 });
    const values = input as Record<string, unknown>;
    const update: Record<string, unknown> = {};
  let requestedUsername: string | null = null;
    if (typeof values.username === "string") {
    requestedUsername = values.username.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,24}$/.test(requestedUsername)) return NextResponse.json({ error: "Username must be 3–24 lowercase letters, numbers or underscores." }, { status: 400 });
    }
    if (typeof values.display_name === "string") update.display_name = values.display_name.trim().slice(0, 100);
    if (typeof values.bio === "string") update.bio = values.bio.trim().slice(0, 300);
    if (typeof values.accepting_letters === "boolean") update.accepting_letters = values.accepting_letters;
    if (!Object.keys(update).length) return NextResponse.json({ error: "No valid profile fields supplied." }, { status: 400 });
    update.updated_at = new Date().toISOString();

    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Sign in to update your profile." }, { status: 401 });
    if (requestedUsername) {
      const { data: current, error: profileError } = await supabase.from("profiles")
        .select("username").eq("id", user.id).maybeSingle();
      if (profileError) throw profileError;
      if (!current) return NextResponse.json({ error: "Profile was not found." }, { status: 404 });
      if (requestedUsername !== current.username) {
        return NextResponse.json({ error: "Your personal letter-box address is permanent and cannot be changed." }, { status: 409 });
      }
    }
    const { data, error } = await supabase.from("profiles").update(update)
      .eq("id", user.id).select("id, username, display_name, bio, accepting_letters").single();
    if (error?.code === "23505") return NextResponse.json({ error: "That username is already in use." }, { status: 409 });
    if (error) throw error;
    return NextResponse.json({ profile: data });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to update profile." }, { status: 500 });
  }
}
