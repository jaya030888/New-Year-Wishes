import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { getServerEnv, getSupabaseSetupError } from "@/lib/env";

const MAX_PAGE_SIZE = 50;

export async function GET(request: Request) {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Sign in to view your collection." }, { status: 401 });

    const url = new URL(request.url);
    const limit = Math.min(Math.max(Number(url.searchParams.get("limit")) || 20, 1), MAX_PAGE_SIZE);
    const cursor = url.searchParams.get("before");
    const view = url.searchParams.get("view") ?? "all";
    if (view !== "all" && view !== "received" && view !== "sent") {
      return NextResponse.json({ error: "Choose all, received or sent letters." }, { status: 400 });
    }
    const [receivedCount, sentCount, scheduledCount] = await Promise.all([
      supabase.from("letters").select("id", { count: "exact", head: true }).eq("recipient_id", user.id),
      supabase.from("letters").select("id", { count: "exact", head: true }).eq("sender_id", user.id),
      supabase.from("letters").select("id", { count: "exact", head: true }).eq("sender_id", user.id).eq("status", "scheduled"),
    ]);
    for (const result of [receivedCount, sentCount, scheduledCount]) {
      if (result.error) throw result.error;
    }
    let query = supabase.from("letters")
      .select("id, recipient_id, sender_id, sender_name, title, body, template_id, stationery, status, unlock_at, created_at, sent_at")
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(limit);
    if (view === "received") query = query.eq("recipient_id", user.id);
    else if (view === "sent") query = query.eq("sender_id", user.id);
    else query = query.or(`recipient_id.eq.${user.id},sender_id.eq.${user.id}`);
    if (cursor) {
      const [createdAt, id] = cursor.split("::");
      if (!createdAt || !id || !/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "Invalid page cursor." }, { status: 400 });
      query = query.or(`created_at.lt.${createdAt},and(created_at.eq.${createdAt},id.lt.${id})`);
    }

    const { data, error } = await query;
    if (error) throw error;
    const last = data?.at(-1);
    return NextResponse.json({
      letters: data ?? [],
      counts: { received: receivedCount.count ?? 0, sent: sentCount.count ?? 0, scheduled: scheduledCount.count ?? 0 },
      nextCursor: data?.length === limit && last ? `${last.created_at}::${last.id}` : null,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : getSupabaseSetupError();
    return NextResponse.json({ error: message }, { status: message.includes("not configured") ? 503 : 500 });
  }
}

export async function POST(request: Request) {
  try {
    const input: unknown = await request.json();
    if (!input || typeof input !== "object") return NextResponse.json({ error: "Invalid letter data." }, { status: 400 });
    const body = input as Record<string, unknown>;
    const recipient = typeof body.recipient === "string" ? body.recipient.trim().toLowerCase() : "";
    const text = typeof body.body === "string" ? body.body : "";
    if (!/^[a-z0-9_]{3,24}$/.test(recipient)) return NextResponse.json({ error: "Enter a valid recipient username." }, { status: 400 });
    if (!text.trim() || text.length > 30000) return NextResponse.json({ error: "Letter text must be between 1 and 30,000 characters." }, { status: 400 });
    const openWhen = typeof body.openWhen === "string" && body.openWhen ? body.openWhen : null;
    const allowedPrompts = ["Open when you're sad","Open when you miss me","Open when you need motivation","Open when you want to laugh","Open when you need a reminder"];
    if (openWhen && !allowedPrompts.includes(openWhen)) return NextResponse.json({ error: "Choose one of the available open-when prompts." }, { status: 400 });
    if (body.stationery && (typeof body.stationery !== "object" || JSON.stringify(body.stationery).length > 2000)) return NextResponse.json({ error: "Stationery settings are invalid." }, { status: 400 });
    const unlockAt = typeof body.unlockAt === "string" ? new Date(body.unlockAt) : null;
    if (unlockAt && (Number.isNaN(unlockAt.valueOf()) || unlockAt.valueOf() <= Date.now())) {
      return NextResponse.json({ error: "Choose an unlock date in the future." }, { status: 400 });
    }

    const songUrl = typeof body.songUrl === "string" && body.songUrl.trim() ? body.songUrl.trim() : null;
    if (songUrl) {
      let parsedSong: URL;
      try { parsedSong = new URL(songUrl); }
      catch { return NextResponse.json({ error: "Enter a valid Spotify or YouTube link." }, { status: 400 }); }
      const allowedHost = ["spotify.com", "youtube.com", "youtu.be"].some((host) => parsedSong.hostname === host || parsedSong.hostname.endsWith(`.${host}`));
      if (parsedSong.protocol !== "https:" || !allowedHost || songUrl.length > 2048) {
        return NextResponse.json({ error: "Only Spotify and YouTube links are accepted." }, { status: 400 });
      }
    }
    const secretPage = typeof body.secretPage === "string" ? body.secretPage : "";
    if (secretPage.length > 5000) return NextResponse.json({ error: "The hidden message must be 5,000 characters or fewer." }, { status: 400 });
    const hasAttachments = body.hasAttachments === true;
    if (body.secretPage !== undefined && typeof body.secretPage !== "string") return NextResponse.json({ error: "The hidden message must be text." }, { status: 400 });

    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    const hasNoSession = authError?.name === "AuthSessionMissingError" || authError?.message === "Auth session missing!";
    if (authError && !hasNoSession) return NextResponse.json({ error: "Your session could not be verified." }, { status: 401 });
    const guestMediaToken = !user && hasAttachments ? randomBytes(32).toString("hex") : null;
    if (hasAttachments) {
      const { supabaseUrl, supabaseSecretKey, supabaseServiceRoleKey } = getServerEnv();
      if (!supabaseUrl || !(supabaseSecretKey || supabaseServiceRoleKey)) {
        return NextResponse.json({ error: "Private media uploads are not configured on the server." }, { status: 503 });
      }
    }
    const { data, error } = await supabase.rpc("submit_letter", {
      p_recipient_username: recipient,
      p_title: typeof body.title === "string" ? body.title.slice(0, 200) : "",
      p_body: text,
      p_template_id: typeof body.template === "string" ? body.template.slice(0, 100) : null,
      p_ps: typeof body.ps === "string" ? body.ps.slice(0, 3000) : null,
      p_signature: typeof body.signature === "string" ? body.signature.slice(0, 200) : null,
      p_stationery: body.stationery && typeof body.stationery === "object" ? body.stationery : {},
      p_is_anonymous: body.anonymous === true,
      p_sender_name: typeof body.senderName === "string" ? body.senderName.slice(0, 100) : null,
      p_unlock_at: unlockAt?.toISOString() ?? null,
      p_recipient_trigger: openWhen,
      p_guest_media_token: guestMediaToken,
      p_song_url: songUrl,
      p_song_note: typeof body.songNote === "string" ? body.songNote.trim().slice(0, 500) : null,
      p_secret_page: secretPage || null,
    });
    if (error) {
      const status = error.message.includes("rate limit") ? 429 : error.message.includes("Recipient not found") ? 404 : 400;
      return NextResponse.json({ error: error.message }, { status });
    }
    return NextResponse.json({ id: data, status: unlockAt ? "scheduled" : "sent", guestMediaToken, senderHasLetterBox: Boolean(user) }, { status: 201, headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : getSupabaseSetupError();
    return NextResponse.json({ error: message }, { status: message.includes("not configured") ? 503 : 500 });
  }
}
