import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getServerEnv } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase-server";

const mimeTypes: Record<string, string[]> = {
  photo: ["image/jpeg", "image/png", "image/webp", "image/avif"],
  audio: ["audio/webm", "audio/ogg", "audio/mpeg", "audio/mp4", "audio/wav"],
  video: ["video/webm", "video/mp4"],
};

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const input: unknown = await request.json();
    const values = input && typeof input === "object" ? input as Record<string, unknown> : {};
    const kind = typeof values.kind === "string" ? values.kind : "";
    const mimeType = typeof values.mimeType === "string" ? values.mimeType : "";
    const size = typeof values.size === "number" ? values.size : 0;
    const filename = typeof values.filename === "string" ? values.filename : "";
    if (!(kind in mimeTypes) || !mimeTypes[kind].includes(mimeType)) return NextResponse.json({ error: "This media type is not allowed." }, { status: 400 });
    if (!Number.isSafeInteger(size) || size < 1 || size > 50 * 1024 * 1024) return NextResponse.json({ error: "Media must be between 1 byte and 50 MB." }, { status: 400 });
    if (!filename || filename.length > 200) return NextResponse.json({ error: "Invalid media filename." }, { status: 400 });

    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Sign in to attach private media." }, { status: 401 });
    const { data: letter, error: letterError } = await supabase.from("letters")
      .select("id").eq("id", id).eq("sender_id", user.id).maybeSingle();
    if (letterError) throw letterError;
    if (!letter) return NextResponse.json({ error: "Only the signed-in sender can attach media." }, { status: 404 });
    const { data: existing, error: existingError } = await supabase.from("letter_media")
      .select("kind").eq("letter_id", id).limit(5);
    if (existingError) throw existingError;
    const existingKindCount = existing?.filter((item) => item.kind === kind).length ?? 0;
    if ((kind === "photo" && existingKindCount >= 3) || (kind !== "photo" && existingKindCount >= 1)) {
      return NextResponse.json({ error: kind === "photo" ? "A letter can include up to three photos." : `This letter already has a ${kind} attachment.` }, { status: 409 });
    }

    const { supabaseUrl, supabaseSecretKey, supabaseServiceRoleKey } = getServerEnv();
    const serverKey = supabaseSecretKey ?? supabaseServiceRoleKey;
    if (!supabaseUrl || !serverKey) return NextResponse.json({ error: "Private media upload requires SUPABASE_SECRET_KEY in server environment. Add it to .env.local; it is never sent to the browser." }, { status: 503 });
    const { error: rateError } = await supabase.rpc("check_media_upload_rate");
    if (rateError) return NextResponse.json({ error: rateError.message }, { status: 429 });
    const extension = filename.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 8) || "bin";
    const path = `${id}/${crypto.randomUUID()}.${extension}`;
    const admin = createClient(supabaseUrl, serverKey, { auth: { autoRefreshToken: false, persistSession: false } });
    const { data, error } = await admin.storage.from("letter-media").createSignedUploadUrl(path, { upsert: false });
    if (error) throw error;
    return NextResponse.json({ path, token: data.token, signedUrl: data.signedUrl }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to prepare private media upload." }, { status: 500 });
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const input: unknown = await request.json();
    const values = input && typeof input === "object" ? input as Record<string, unknown> : {};
    const kind = typeof values.kind === "string" ? values.kind : "";
    const mimeType = typeof values.mimeType === "string" ? values.mimeType : "";
    const path = typeof values.path === "string" ? values.path : "";
    if (!(kind in mimeTypes) || !mimeTypes[kind].includes(mimeType) || !path.startsWith(`${id}/`)) {
      return NextResponse.json({ error: "Invalid media confirmation." }, { status: 400 });
    }

    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Sign in to attach private media." }, { status: 401 });
    const { data: letter, error: letterError } = await supabase.from("letters")
      .select("id").eq("id", id).eq("sender_id", user.id).maybeSingle();
    if (letterError) throw letterError;
    if (!letter) return NextResponse.json({ error: "Only the signed-in sender can attach media." }, { status: 404 });

    const { supabaseUrl, supabaseSecretKey, supabaseServiceRoleKey } = getServerEnv();
    const serverKey = supabaseSecretKey ?? supabaseServiceRoleKey;
    if (!supabaseUrl || !serverKey) return NextResponse.json({ error: "Private media verification requires SUPABASE_SECRET_KEY on the server." }, { status: 503 });
    const admin = createClient(supabaseUrl, serverKey, { auth: { autoRefreshToken: false, persistSession: false } });
    const filename = path.split("/")[1];
    const { data: objects, error: listError } = await admin.storage.from("letter-media").list(id,{search:filename,limit:1});
    if (listError) throw listError;
    const stored = objects?.find((object) => object.name === filename);
    if (!stored) return NextResponse.json({ error: "Uploaded object was not found." }, { status: 404 });
    const storedSize = Number(stored.metadata?.size ?? 0);
    if (!storedSize || storedSize > 50 * 1024 * 1024) {
      await admin.storage.from("letter-media").remove([path]);
      return NextResponse.json({ error: "Uploaded media must be at most 50 MB." }, { status: 413 });
    }
    const { data: signedFile, error: signError } = await admin.storage.from("letter-media").createSignedUrl(path,60);
    if (signError) throw signError;
    const rangedResponse=await fetch(signedFile.signedUrl,{headers:{Range:"bytes=0-31"},cache:"no-store"});
    if(!rangedResponse.ok||!rangedResponse.body)throw new Error("The uploaded file could not be inspected.");
    const reader=rangedResponse.body.getReader();
    const sample=new Uint8Array(32);
    let offset=0;
    try{
      while(offset<sample.length){
        const part=await reader.read();
        if(part.done)break;
        const length=Math.min(part.value.length,sample.length-offset);
        sample.set(part.value.subarray(0,length),offset);offset+=length;
      }
    }finally{await reader.cancel();}
    const signature=sample.subarray(0,offset);
    if (!matchesMediaSignature(signature, mimeType)) {
      await admin.storage.from("letter-media").remove([path]);
      return NextResponse.json({ error: "The uploaded content does not match its declared file type." }, { status: 415 });
    }

    const { data, error } = await supabase.from("letter_media").insert({
      letter_id: id, kind, storage_path: path,
      caption: typeof values.caption === "string" ? values.caption.trim().slice(0, 300) : null,
    }).select("id, kind, storage_path, caption").single();
    if (error) {
      await admin.storage.from("letter-media").remove([path]);
      throw error;
    }
    return NextResponse.json({ media: data }, { status: 201, headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to verify private media." }, { status: 500 });
  }
}

function matchesMediaSignature(bytes: Uint8Array, mime: string) {
  if (mime === "image/jpeg") return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (mime === "image/png") return bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  if (mime === "image/webp") return String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  if (mime === "image/avif") return String.fromCharCode(...bytes.slice(4, 12)).includes("ftypavif");
  if (mime === "video/mp4" || mime === "audio/mp4") return String.fromCharCode(...bytes.slice(4, 8)) === "ftyp";
  if (mime === "video/webm" || mime === "audio/webm") return bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3;
  if (mime === "audio/ogg") return String.fromCharCode(...bytes.slice(0, 4)) === "OggS";
  if (mime === "audio/mpeg") return String.fromCharCode(...bytes.slice(0, 3)) === "ID3" || bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0;
  if (mime === "audio/wav") return String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WAVE";
  return false;
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Sign in to open private media." }, { status: 401 });
    const { data: letter, error: letterError } = await supabase.from("letters")
      .select("id").eq("id", id).maybeSingle();
    if (letterError) throw letterError;
    if (!letter) return NextResponse.json({ error: "Letter not found or not yet unlocked." }, { status: 404 });
    const { data: files, error } = await supabase.from("letter_media")
      .select("id, kind, storage_path, caption").eq("letter_id", id).limit(10);
    if (error) throw error;
    const paths = (files ?? []).flatMap((file) => file.storage_path ? [file.storage_path] : []);
    if (!paths.length) return NextResponse.json({ media: [] }, { headers: { "Cache-Control": "private, no-store" } });
    const { data: signed, error: signError } = await supabase.storage.from("letter-media").createSignedUrls(paths, 300);
    if (signError) throw signError;
    const media = (files ?? []).map((file) => ({
      ...file,
      signedUrl: signed?.find((item) => item.path === file.storage_path)?.signedUrl ?? null,
    }));
    return NextResponse.json({ media }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to open private media." }, { status: 500 });
  }
}
