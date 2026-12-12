import { bookPdfSize, getBook, getBookPdfRange } from "@/lib/books";
import { readAccess } from "@/lib/access";

export const runtime = "nodejs";

// Streams a book (or its free sample) to the in-browser reader — never as a download.
// Supports HTTP Range so big books open on the first pages without loading the whole file.
const CHUNK_MAX = 4 * 1024 * 1024;

async function resolve(req: Request, id: string) {
  const wantSample = new URL(req.url).searchParams.get("sample") === "1";
  const book = await getBook(id);
  if (!book) return { error: new Response("Not found", { status: 404 }) };
  const access = await readAccess(book);
  if (access === "none" || (access === "sample" && !wantSample)) {
    return { error: new Response("Sign in with the account that bought this book.", { status: 403 }) };
  }
  const which: "pdf" | "sample" = wantSample && book.hasSample ? "sample" : "pdf";
  const size = await bookPdfSize(book.id, which);
  if (!size) return { error: new Response("File unavailable", { status: 404 }) };
  return { book, which, size };
}

const baseHeaders = {
  "Content-Type": "application/pdf",
  "Accept-Ranges": "bytes",
  "Cache-Control": "private, no-store",
  "Content-Disposition": "inline",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex",
};

export async function HEAD(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const r = await resolve(req, (await params).id);
  if ("error" in r) return r.error;
  return new Response(null, { headers: { ...baseHeaders, "Content-Length": String(r.size) } });
}

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const r = await resolve(req, (await params).id);
  if ("error" in r) return r.error;

  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") ?? "");
  if (range) {
    let start = range[1] ? Number(range[1]) : NaN;
    let end = range[2] ? Number(range[2]) : NaN;
    if (Number.isNaN(start)) {
      start = Math.max(0, r.size - end); // suffix range: last N bytes
      end = r.size - 1;
    }
    if (Number.isNaN(end) || end >= r.size) end = r.size - 1;
    end = Math.min(end, start + CHUNK_MAX - 1);
    if (start > end || start >= r.size) {
      return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${r.size}` } });
    }
    const part = await getBookPdfRange(r.book.id, r.which, start, end - start + 1);
    if (!part) return new Response("File unavailable", { status: 404 });
    return new Response(new Uint8Array(part), {
      status: 206,
      headers: { ...baseHeaders, "Content-Length": String(part.length), "Content-Range": `bytes ${start}-${end}/${r.size}` },
    });
  }

  const whole = await getBookPdfRange(r.book.id, r.which, 0, r.size);
  if (!whole) return new Response("File unavailable", { status: 404 });
  return new Response(new Uint8Array(whole), { headers: { ...baseHeaders, "Content-Length": String(whole.length) } });
}
