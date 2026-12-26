import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { getSupabaseSetupError } from "@/lib/env";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ username: string }> },
) {
  try {
    const { username } = await params;
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("profiles")
      .select("username, display_name, bio, profile_image, accepting_letters")
      .eq("username", username.toLowerCase())
      .maybeSingle();
    if (error) throw error;
    if (!data) return NextResponse.json({ error: "Collection not found." }, { status: 404 });
    return NextResponse.json(data, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : getSupabaseSetupError();
    return NextResponse.json({ error: message }, { status: 503 });
  }
}
