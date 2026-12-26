import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";

export async function GET(request: Request) {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Sign in to view your timeline." }, { status: 401 });
    const url = new URL(request.url);
    const limit = Math.min(Math.max(Number(url.searchParams.get("limit")) || 30, 1), 50);
    let query = supabase.from("memory_timeline_entries")
      .select("id, entry_date, title, description, photo_path, location")
      .order("entry_date", { ascending: false }).order("id", { ascending: false }).limit(limit);
    const before = url.searchParams.get("before");
    if (before) {
      const [date, id] = before.split("::");
      if (!date || !id || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "Invalid page cursor." }, { status: 400 });
      query = query.or(`entry_date.lt.${date},and(entry_date.eq.${date},id.lt.${id})`);
    }
    const { data, error } = await query;
    if (error) throw error;
    const last = data?.at(-1);
    return NextResponse.json({ memories: data, nextCursor: data?.length === limit && last ? `${last.entry_date}::${last.id}` : null });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to load timeline." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const input: unknown = await request.json();
    const values = input && typeof input === "object" ? input as Record<string, unknown> : {};
    const title = typeof values.title === "string" ? values.title.trim() : "";
    const date = typeof values.date === "string" ? values.date : "";
    if (!title || title.length > 200 || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return NextResponse.json({ error: "A title and valid date are required." }, { status: 400 });
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Sign in to add a memory." }, { status: 401 });
    const { data, error } = await supabase.from("memory_timeline_entries").insert({
      owner_id: user.id, title, entry_date: date,
      description: typeof values.description === "string" ? values.description.trim().slice(0, 5000) : null,
      location: typeof values.location === "string" ? values.location.trim().slice(0, 200) : null,
    }).select("id, entry_date, title, description, location").single();
    if (error) throw error;
    return NextResponse.json({ memory: data }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to save memory." }, { status: 500 });
  }
}
