import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Sign in to read replies." }, { status: 401 });
    const { data, error } = await supabase.from("letter_replies")
      .select("id, author_id, body, created_at").eq("letter_id", id)
      .order("created_at", { ascending: true }).limit(100);
    if (error) throw error;
    return NextResponse.json({ replies: data });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to load replies." }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const input: unknown = await request.json();
    const body = input && typeof input === "object" && "body" in input && typeof input.body === "string" ? input.body.trim() : "";
    if (!body || body.length > 10000) return NextResponse.json({ error: "Reply must be between 1 and 10,000 characters." }, { status: 400 });
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Sign in to reply." }, { status: 401 });
    const { data, error } = await supabase.from("letter_replies")
      .insert({ letter_id: id, author_id: user.id, body }).select("id, body, created_at").single();
    if (error) throw error;
    return NextResponse.json({ reply: data }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to save reply." }, { status: 500 });
  }
}
