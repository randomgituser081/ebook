"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { FileText, ImagePlus, Info, Loader2, Upload } from "lucide-react";
import { CoverArt } from "@/component/Book3D";
import { Label, Notice, inputClass, primaryButton, secondaryButton, textareaClass } from "@/component/ui";
import type { Book } from "@/lib/books";
import { CATEGORIES } from "@/lib/categories";
import { formatNaira } from "@/lib/format";

/**
 * Add / edit a book. Admins publish directly; authors save a draft or send it for review and
 * see what they'll earn per sale. Uploads show real progress (books can be large PDFs).
 */
export function BookEditor({
  mode,
  book,
  commissionPercent = 20,
  penName = "",
}: {
  mode: "admin" | "author";
  book?: Book;
  commissionPercent?: number;
  penName?: string;
}) {
  const router = useRouter();
  const editing = Boolean(book);
  const [title, setTitle] = useState(book?.title ?? "");
  const [price, setPrice] = useState(book ? String(book.priceNaira) : "");
  const [pdf, setPdf] = useState<File | null>(null);
  const [cover, setCover] = useState<File | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");

  const coverUrl = useMemo(() => (cover ? URL.createObjectURL(cover) : null), [cover]);
  useEffect(() => () => void (coverUrl && URL.revokeObjectURL(coverUrl)), [coverUrl]);

  const priceNum = Number(price) || 0;
  const earn = Math.floor((priceNum * (100 - commissionPercent)) / 100);
  const endpoint =
    mode === "admin"
      ? editing ? `/api/admin/books/${book!.id}` : "/api/admin/books"
      : editing ? `/api/author/books/${book!.id}` : "/api/author/books";
  const back = mode === "admin" ? "/admin/books" : "/author/books";
  const replacingApprovedPdf = mode === "author" && book?.status === "approved" && Boolean(pdf);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const form = new FormData(event.currentTarget);
    form.set("intent", submitter?.value ?? "submit");
    setError("");
    setProgress(0);

    // XMLHttpRequest (not fetch) so a big PDF shows upload progress.
    const xhr = new XMLHttpRequest();
    xhr.open("POST", endpoint);
    xhr.upload.onprogress = (e) => e.lengthComputable && setProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      let data: { error?: string } | null = null;
      try {
        data = JSON.parse(xhr.responseText);
      } catch {}
      if (xhr.status >= 200 && xhr.status < 300) {
        router.push(back);
        router.refresh();
      } else {
        setError(data?.error ?? "Could not save the book.");
        setProgress(null);
      }
    };
    xhr.onerror = () => {
      setError("Network error — if you uploaded a large PDF, check your connection and try again.");
      setProgress(null);
    };
    xhr.send(form);
  };

  const busy = progress !== null;
  const previewBook = { id: book?.id ?? "new", title: title || "Your title", author: mode === "author" ? penName : book?.author ?? "", hasCover: Boolean(book?.hasCover) && !cover, coverRatio: book?.coverRatio ?? null, updatedAt: book?.updatedAt ?? 0 };

  return (
    <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[1fr_300px]">
      <div className="space-y-6 rounded-3xl border border-black/5 bg-white p-6 sm:p-8">
        {book?.status === "rejected" && book.reviewNote && (
          <Notice tone="warn">
            <b>Changes requested by Maekandex:</b> {book.reviewNote}
          </Notice>
        )}
        <div>
          <Label htmlFor="title">Title</Label>
          <input id="title" name="title" required value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} />
        </div>
        <div>
          <Label htmlFor="subtitle" hint="(one line shown under the title)">Subtitle</Label>
          <input id="subtitle" name="subtitle" defaultValue={book?.subtitle} className={inputClass} />
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          {mode === "admin" ? (
            <div>
              <Label htmlFor="author">Author</Label>
              <input id="author" name="author" defaultValue={book?.author} disabled={Boolean(book?.authorId)} className={inputClass} />
              {book?.authorId && <p className="mt-1.5 text-xs text-gray-500">Set by the author&apos;s profile.</p>}
            </div>
          ) : (
            <input type="hidden" name="author" value={penName} />
          )}
          <div>
            <Label htmlFor="category">Category</Label>
            <select id="category" name="category" defaultValue={book?.category ?? ""} className={inputClass}>
              <option value="">Choose…</option>
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <Label htmlFor="description" hint="(blank line between paragraphs)">About this book</Label>
          <textarea id="description" name="description" rows={7} defaultValue={book?.description} className={textareaClass} />
        </div>
        <div>
          <Label htmlFor="highlights" hint="(one per line — what the reader gets)">Highlights</Label>
          <textarea id="highlights" name="highlights" rows={5} defaultValue={book?.highlights.join("\n")} className={textareaClass} />
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <Label htmlFor="priceNaira" hint="(₦)">Price</Label>
            <input id="priceNaira" name="priceNaira" type="number" min={100} step={1} required value={price} onChange={(e) => setPrice(e.target.value)} className={inputClass} />
          </div>
          <div>
            <Label htmlFor="compareAtNaira" hint="(₦, optional — shown struck through)">Original price</Label>
            <input id="compareAtNaira" name="compareAtNaira" type="number" min={100} step={1} defaultValue={book?.compareAtNaira ?? ""} className={inputClass} />
          </div>
        </div>
        {mode === "author" && priceNum >= 100 && (
          <div className="flex items-center justify-between rounded-2xl bg-emerald-50 p-4 text-emerald-900">
            <span className="text-sm">You earn per copy sold <span className="opacity-70">(after Maekandex&apos;s {commissionPercent}%)</span></span>
            <span className="text-2xl font-black">{formatNaira(earn)}</span>
          </div>
        )}

        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <Label htmlFor="pdf" hint={editing ? "(leave empty to keep the current file)" : undefined}>Book file (PDF)</Label>
            <label htmlFor="pdf" className="flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-dashed border-glass bg-[color:var(--surface)] p-4 transition hover:border-brand/40">
              {pdf ? <FileText className="size-6 shrink-0 text-brand" /> : <Upload className="size-6 shrink-0 text-gray-400" />}
              <span className="min-w-0 text-sm">
                <span className="block truncate font-semibold text-heading-deep">{pdf ? pdf.name : editing ? "Replace the PDF" : "Choose the PDF"}</span>
                <span className="text-xs text-gray-500">{pdf ? `${(pdf.size / 1024 / 1024).toFixed(1)} MB` : "Pages are counted for you"}</span>
              </span>
              <input id="pdf" name="pdf" type="file" accept="application/pdf" required={!editing} className="sr-only" onChange={(e) => setPdf(e.target.files?.[0] ?? null)} />
            </label>
          </div>
          <div>
            <Label htmlFor="cover" hint="(PNG / JPG / WEBP, 3:4)">Cover image</Label>
            <label htmlFor="cover" className="flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-dashed border-glass bg-[color:var(--surface)] p-4 transition hover:border-brand/40">
              <ImagePlus className={`size-6 shrink-0 ${cover ? "text-brand" : "text-gray-400"}`} />
              <span className="min-w-0 text-sm">
                <span className="block truncate font-semibold text-heading-deep">{cover ? cover.name : book?.hasCover ? "Replace the cover" : "Choose a cover"}</span>
                <span className="text-xs text-gray-500">No cover? We design one from the title.</span>
              </span>
              <input id="cover" name="cover" type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => setCover(e.target.files?.[0] ?? null)} />
            </label>
          </div>
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <Label htmlFor="samplePages" hint="(free preview; empty = about 10%)">Sample pages</Label>
            <input id="samplePages" name="samplePages" type="number" min={0} max={40} defaultValue={book?.samplePages ?? ""} className={inputClass} />
          </div>
          <div>
            <Label htmlFor="pages" hint="(optional — counted automatically)">Pages</Label>
            <input id="pages" name="pages" type="number" min={1} defaultValue={book?.pages ?? ""} className={inputClass} />
          </div>
        </div>

        <label className="flex items-center gap-3 text-base text-gray-700">
          <input type="checkbox" name="published" defaultChecked={book ? book.published : true} className="size-5 accent-[#5b2a4a]" />
          {mode === "admin" ? "Published (visible in the store)" : "List it in the store once approved"}
        </label>

        {replacingApprovedPdf && (
          <Notice tone="warn">
            <span className="flex gap-2"><Info className="mt-0.5 size-4 shrink-0" /> Replacing the PDF sends the book back for a quick review. It leaves the store until it&apos;s approved again; buyers keep reading the new version.</span>
          </Notice>
        )}
        {error && <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</p>}
        {busy && (
          <div>
            <div className="h-2 overflow-hidden rounded-full bg-glass">
              <div className="h-full rounded-full bg-gradient-to-r from-brand-magenta to-brand transition-[width]" style={{ width: `${progress}%` }} />
            </div>
            <p className="mt-2 text-sm text-gray-500">{progress! < 100 ? `Uploading… ${progress}%` : "Processing the book (counting pages, making the sample)…"}</p>
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          {mode === "admin" ? (
            <button type="submit" value="submit" disabled={busy} className={primaryButton}>
              {busy && <Loader2 className="size-4 animate-spin" />} {editing ? "Save changes" : "Add book"}
            </button>
          ) : (
            <>
              <button type="submit" value="submit" disabled={busy} className={primaryButton}>
                {busy && <Loader2 className="size-4 animate-spin" />}
                {book?.status === "approved" ? "Save changes" : book?.status === "pending" ? "Update submission" : "Submit for review"}
              </button>
              {(!book || book.status === "draft" || book.status === "rejected") && (
                <button type="submit" value="draft" disabled={busy} className={secondaryButton}>Save as draft</button>
              )}
            </>
          )}
          <button type="button" onClick={() => router.push(back)} disabled={busy} className={secondaryButton}>Cancel</button>
        </div>
      </div>

      <aside className="hidden lg:block">
        <div className="sticky top-8 space-y-4">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-gray-400">Cover preview</p>
          <div className="aspect-[3/4] overflow-hidden rounded-r-xl rounded-l-sm shadow-[0_30px_60px_-25px_rgba(91,42,74,0.6)] [container-type:inline-size]">
            {coverUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={coverUrl} alt="" className="h-full w-full object-cover" />
            ) : (
              <CoverArt book={previewBook} width={480} />
            )}
          </div>
          <p className="text-center text-sm font-bold text-heading-deep">{priceNum ? formatNaira(priceNum) : "Set a price"}</p>
        </div>
      </aside>
    </form>
  );
}
