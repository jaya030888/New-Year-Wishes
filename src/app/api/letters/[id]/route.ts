import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.from("letters")
      .select("id, recipient_id, sender_id, sender_name, title, body, ps, signature, template_id, stationery, status, unlock_at, created_at, sent_at, letter_media(id, kind, storage_path, external_url, caption), letter_photos(id, storage_path, caption, story, position), letter_songs(id, platform, url, note), secret_pages(body)")
      .eq("id", id)
      .maybeSingle();
    if (error) throw error;
    if (!data) {
      const { data: state, error: stateError } = await supabase.rpc("get_open_when_state", { p_letter_id: id });
      if (stateError) throw stateError;
      const availability = Array.isArray(state) ? state[0] : null;
      if (availability?.is_recipient && availability.is_locked) {
        return NextResponse.json({ locked: true, prompt: availability.prompt, unlockAt: availability.unlock_at }, { status: 423 });
      }
      return NextResponse.json({ error: "Letter not found or not yet unlocked." }, { status: 404 });
    }
    return NextResponse.json({ letter: data }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to load this letter." }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const input: unknown = await request.json();
    if (!input || typeof input !== "object") return NextResponse.json({ error: "Invalid update." }, { status: 400 });
    const values = input as Record<string, unknown>;
    const update: Record<string, unknown> = {};
    if (typeof values.title === "string") update.title = values.title.slice(0, 200);
    if (typeof values.body === "string" && values.body.length <= 30000) update.body = values.body;
    if (typeof values.ps === "string") update.ps = values.ps.slice(0, 3000);
    if (!Object.keys(update).length) return NextResponse.json({ error: "No valid fields to update." }, { status: 400 });
    update.updated_at = new Date().toISOString();

    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Sign in to edit a letter." }, { status: 401 });
    const { data, error } = await supabase.from("letters").update(update)
      .eq("id", id).eq("sender_id", user.id).select("id").maybeSingle();
    if (error) throw error;
    if (!data) return NextResponse.json({ error: "Letter not found or you are not its sender." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to update this letter." }, { status: 500 });
  }
}
