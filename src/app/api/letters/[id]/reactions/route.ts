import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const input: unknown = await request.json();
    const kind = input && typeof input === "object" && "kind" in input && typeof input.kind === "string" ? input.kind : "";
    if (!["heart", "thank_you", "hugs"].includes(kind)) return NextResponse.json({ error: "Choose a supported reaction." }, { status: 400 });
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Sign in to react." }, { status: 401 });

    const { data: current, error: readError } = await supabase.from("reactions")
      .select("kind").eq("letter_id", id).eq("profile_id", user.id).maybeSingle();
    if (readError) throw readError;
    if (current?.kind === kind) {
      const { error } = await supabase.from("reactions").delete().eq("letter_id", id).eq("profile_id", user.id);
      if (error) throw error;
      return NextResponse.json({ active: false });
    }
    const { error } = await supabase.from("reactions").upsert({ letter_id: id, profile_id: user.id, kind });
    if (error) throw error;
    return NextResponse.json({ active: true, kind });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to save reaction." }, { status: 500 });
  }
}
