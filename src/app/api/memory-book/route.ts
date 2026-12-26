import { NextResponse } from "next/server";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { createSupabaseServerClient } from "@/lib/supabase-server";

type BookSection = { title: string; date?: string; body: string };

function safePdfText(value: string) {
  return value.replace(/[^\x20-\xFF]/g, "?");
}

export async function POST(request: Request) {
  try {
    const input: unknown = await request.json();
    const values = input && typeof input === "object" ? input as Record<string, unknown> : {};
    const title = typeof values.title === "string" ? values.title.trim().slice(0, 100) : "Letters from 2026";
    const cover = typeof values.cover === "string" ? values.cover : "Midnight & gold";
    const includeSenderNames = values.includeSenderNames !== false;
    const includeTimeline = values.includeTimeline !== false;
    const ids = Array.isArray(values.letterIds) ? values.letterIds.filter((id): id is string => typeof id === "string").slice(0, 200) : [];
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Sign in to generate your memory book." }, { status: 401 });

    const letterQuery = supabase.from("letters")
      .select("id, title, body, sender_name, created_at, recipient_id, sender_id, status, unlock_at")
      .or(`recipient_id.eq.${user.id},sender_id.eq.${user.id}`)
      .in("id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"])
      .order("created_at", { ascending: true }).limit(200);
    const { data: letters, error: letterError } = await letterQuery;
    if (letterError) throw letterError;

    const memoriesResult = includeTimeline
      ? await supabase.from("memory_timeline_entries").select("entry_date, title, description").order("entry_date", { ascending: true }).limit(200)
      : { data: [], error: null };
    if (memoriesResult.error) throw memoriesResult.error;

    const sections: BookSection[] = [
      ...(letters ?? []).map((letter) => ({
        title: letter.title || "A letter",
        date: new Date(letter.created_at).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }),
        body: `${includeSenderNames && letter.sender_name ? `From ${letter.sender_name}\n\n` : ""}${letter.body}`,
      })),
      ...(memoriesResult.data ?? []).map((memory) => ({
        title: memory.title,
        date: memory.entry_date,
        body: memory.description || "",
      })),
    ].sort((a,b) => (a.date || "").localeCompare(b.date || ""));

    const pdf = await PDFDocument.create();
    const serif = await pdf.embedFont(StandardFonts.TimesRoman);
    const italic = await pdf.embedFont(StandardFonts.TimesRomanItalic);
    const pageSize: [number, number] = [595.28, 841.89];
    let page = pdf.addPage(pageSize);
    let y = page.getHeight() - 72;
    const margin = 64;
    const addPage = () => { page = pdf.addPage(pageSize); y = page.getHeight() - 72; };
    const wrap = (text: string, font: typeof serif, size: number, maxWidth: number) => {
      const lines: string[] = [];
      let line = "";
      for (const word of safePdfText(text).split(/\s+/)) {
        const next = line ? `${line} ${word}` : word;
        if (line && font.widthOfTextAtSize(next, size) > maxWidth) {
          lines.push(line); line = word;
        } else line = next;
      }
      if (line) lines.push(line);
      return lines;
    };

    const coverColor = cover === "Vintage cream" ? rgb(0.38, 0.3, 0.2) : cover === "Blush garden" ? rgb(0.44, 0.18, 0.23) : rgb(0.09, 0.14, 0.23);
    page.drawText(safePdfText(title), { x: margin, y, size: 30, font: serif, color: coverColor, maxWidth: page.getWidth() - margin * 2 });
    y -= 34;
    page.drawText("A collection of words and moments worth keeping", { x: margin, y, size: 11, font: italic, color: rgb(0.62, 0.49, 0.29) });
    y -= 46;

    if (!sections.length) {
      page.drawText("Your saved letters and timeline memories will appear here.", { x: margin, y, size: 13, font: serif });
    }

    for (const section of sections) {
      if (y < 130) addPage();
      page.drawText(safePdfText(section.title), { x: margin, y, size: 19, font: serif, color: rgb(0.09, 0.14, 0.23), maxWidth: page.getWidth() - margin * 2 });
      y -= 20;
      if (section.date) {
        page.drawText(safePdfText(section.date), { x: margin, y, size: 9, font: italic, color: rgb(0.62, 0.49, 0.29) });
        y -= 20;
      }
      for (const paragraph of section.body.split(/\n+/)) {
        if (!paragraph.trim()) continue;
        for (const line of wrap(paragraph, serif, 11, page.getWidth() - margin * 2)) {
          if (y < 60) addPage();
          page.drawText(line, { x: margin, y, size: 11, font: serif, color: rgb(0.16, 0.15, 0.13) });
          y -= 16;
        }
        y -= 8;
      }
      y -= 22;
    }

    for (const [index, currentPage] of pdf.getPages().entries()) {
      currentPage.drawText(String(index + 1), { x: currentPage.getWidth() - margin, y: 28, size: 9, font: italic, color: rgb(0.62, 0.49, 0.29) });
    }
    const bytes = await pdf.save();
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="memory-book-${Date.now()}.pdf"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to generate your memory book." }, { status: 500 });
  }
}
