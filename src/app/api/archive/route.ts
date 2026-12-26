import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";

export async function GET() {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Sign in to view your archive." }, { status: 401 });
    const [letters, photos, audio, video, songs, postcards] = await Promise.all([
      supabase.from("letters").select("id", { count: "exact", head: true }).or(`recipient_id.eq.${user.id},sender_id.eq.${user.id}`),
      supabase.from("letter_media").select("id", { count: "exact", head: true }).eq("kind", "photo"),
      supabase.from("letter_media").select("id", { count: "exact", head: true }).eq("kind", "audio"),
      supabase.from("letter_media").select("id", { count: "exact", head: true }).eq("kind", "video"),
      supabase.from("letter_songs").select("id", { count: "exact", head: true }),
      supabase.from("postcards").select("id", { count: "exact", head: true }),
    ]);
    for (const result of [letters, photos, audio, video, songs, postcards]) if (result.error) throw result.error;
    const { data: recent, error } = await supabase.from("letters")
      .select("id, title, body, sender_name, status, created_at, unlock_at")
      .or(`recipient_id.eq.${user.id},sender_id.eq.${user.id}`)
      .order("created_at", { ascending: false }).limit(50);
    if (error) throw error;
    return NextResponse.json({
      counts: { letters: letters.count ?? 0, photos: photos.count ?? 0, audio: audio.count ?? 0, video: video.count ?? 0, songs: songs.count ?? 0, postcards: postcards.count ?? 0 },
      letters: recent ?? [],
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to load archive." }, { status: 500 });
  }
}
