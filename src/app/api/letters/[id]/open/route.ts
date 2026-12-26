import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Sign in to open this letter." }, { status: 401 });
    const { data, error } = await supabase.rpc("open_when_letter", { p_letter_id: id });
    if (error) {
      const status = error.message.includes("still sealed") ? 423 : 404;
      return NextResponse.json({ error: error.message }, { status });
    }
    return NextResponse.json({ opened: data === true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to open this letter." }, { status: 500 });
  }
}
