"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  List,
  Maximize,
  Minimize,
  Minus,
  Moon,
  Plus,
  ShoppingBag,
  Sun,
  Coffee,
  X,
} from "lucide-react";
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist";

type Theme = "light" | "sepia" | "dark";
type OutlineItem = { title: string; page: number | null; depth: number };

const THEME_STYLE: Record<Theme, { bg: string; bar: string; filter: string }> = {
  light: { bg: "bg-[#ece6ea]", bar: "bg-white/90 text-heading-deep border-black/5", filter: "none" },
  sepia: { bg: "bg-[#e9dcc4]", bar: "bg-[#f6ecd9]/95 text-[#4b3621] border-[#4b3621]/10", filter: "sepia(0.45) saturate(0.9) brightness(0.97)" },
  dark: { bg: "bg-[#120910]", bar: "bg-[#1c0b16]/95 text-white border-white/10", filter: "invert(0.92) hue-rotate(180deg) brightness(0.9)" },
};

const MAX_DPR = 2;
const KEEP_RENDERED = 6; // pages kept drawn either side of the current one

/**
 * In-browser book reader (pdf.js). Pages render to <canvas> only — no text layer, no download,
 * no print — with the reader's email watermarked across every page. Remembers where you stopped.
 */
export function Reader({
  bookId,
  title,
  sample,
  watermark,
  initialPage,
  buyHref,
  priceLabel,
  backHref,
}: {
  bookId: string;
  title: string;
  sample: boolean;
  watermark: string;
  initialPage: number;
  buyHref: string;
  priceLabel: string;
  backHref: string;
}) {
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [sizes, setSizes] = useState<Array<{ w: number; h: number }>>([]);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(0);
  const [page, setPage] = useState(initialPage);
  const [zoom, setZoom] = useState(1);
  const [width, setWidth] = useState(800);
  const [theme, setTheme] = useState<Theme>("light");
  const [outline, setOutline] = useState<OutlineItem[]>([]);
  const [tocOpen, setTocOpen] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [chrome, setChrome] = useState(true);
  const [jump, setJump] = useState("");

  const scroller = useRef<HTMLDivElement>(null);
  const pageEls = useRef<Array<HTMLDivElement | null>>([]);
  const rendered = useRef(new Map<number, { scale: number; task?: RenderTask }>());
  const visible = useRef(new Set<number>());
  const restored = useRef(false);

  // ---- Settings remembered on this device
  useEffect(() => {
    try {
      const saved = localStorage.getItem("mkx-reader-theme") as Theme | null;
      if (saved && saved in THEME_STYLE) setTheme(saved);
      const z = Number(localStorage.getItem("mkx-reader-zoom"));
      if (z >= 0.5 && z <= 3) setZoom(z);
    } catch {}
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem("mkx-reader-theme", theme);
      localStorage.setItem("mkx-reader-zoom", String(zoom));
    } catch {}
  }, [theme, zoom]);

  // ---- Load the document (range requests: big books open without downloading everything)
  useEffect(() => {
    let cancelled = false;
    let destroy: (() => void) | undefined;
    (async () => {
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
        const task = pdfjs.getDocument({
          url: `/api/read/${bookId}${sample ? "?sample=1" : ""}`,
          withCredentials: true,
          rangeChunkSize: 512 * 1024,
          disableAutoFetch: true,
          disableStream: true,
        });
        destroy = () => void task.destroy();
        task.onProgress = ({ loaded: l, total }: { loaded: number; total: number }) => {
          if (total) setLoaded(Math.min(99, Math.round((l / total) * 100)));
        };
        const pdf = await task.promise;
        if (cancelled) return;
        const first = await pdf.getPage(1);
        const vp = first.getViewport({ scale: 1 });
        // Assume every page is the size of page 1 until each one is measured.
        setSizes(Array.from({ length: pdf.numPages }, () => ({ w: vp.width, h: vp.height })));
        setDoc(pdf);
        setLoaded(100);

        const raw = await pdf.getOutline().catch(() => null);
        if (raw && !cancelled) {
          const items: OutlineItem[] = [];
          const walk = async (nodes: typeof raw, depth: number) => {
            for (const node of nodes) {
              let target: number | null = null;
              try {
                const dest = typeof node.dest === "string" ? await pdf.getDestination(node.dest) : node.dest;
                if (dest?.[0]) target = (await pdf.getPageIndex(dest[0] as never)) + 1;
              } catch {}
              items.push({ title: node.title, page: target, depth });
              if (node.items?.length && depth < 2) await walk(node.items, depth + 1);
            }
          };
          await walk(raw, 0);
          setOutline(items.filter((i) => i.page));
        }
      } catch (e) {
        if (!cancelled) {
          const msg = String((e as Error)?.message ?? "");
          setError(/403|Unexpected server response \(403\)/.test(msg) ? "forbidden" : "failed");
        }
      }
    })();
    return () => {
      cancelled = true;
      destroy?.();
    };
  }, [bookId, sample]);

  // ---- Fit-to-width base
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(Math.min(el.clientWidth - 24, 900)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const pages = doc?.numPages ?? 0;
  const pageWidth = Math.round(width * zoom);
  const heightOf = useCallback((i: number) => {
    const s = sizes[i] ?? sizes[0];
    return s ? Math.round((pageWidth * s.h) / s.w) : Math.round(pageWidth * 1.414);
  }, [sizes, pageWidth]);

  // ---- Draw a page onto its canvas at the current size
  const renderPage = useCallback(
    async (index: number) => {
      if (!doc) return;
      const holder = pageEls.current[index];
      const canvas = holder?.querySelector("canvas");
      if (!holder || !canvas) return;
      const existing = rendered.current.get(index);
      if (existing && existing.scale === pageWidth) return;
      existing?.task?.cancel();
      const entry: { scale: number; task?: RenderTask } = { scale: pageWidth };
      rendered.current.set(index, entry);
      try {
        const pdfPage = await doc.getPage(index + 1);
        const base = pdfPage.getViewport({ scale: 1 });
        if (!sizes[index] || sizes[index].w !== base.width || sizes[index].h !== base.height) {
          setSizes((prev) => {
            const next = [...prev];
            next[index] = { w: base.width, h: base.height };
            return next;
          });
        }
        const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
        const viewport = pdfPage.getViewport({ scale: (pageWidth / base.width) * dpr });
        const off = document.createElement("canvas");
        off.width = Math.floor(viewport.width);
        off.height = Math.floor(viewport.height);
        const task = pdfPage.render({ canvas: off, canvasContext: off.getContext("2d")!, viewport });
        entry.task = task;
        await task.promise;
        if (rendered.current.get(index) !== entry) return;
        canvas.width = off.width;
        canvas.height = off.height;
        canvas.getContext("2d")!.drawImage(off, 0, 0);
        canvas.dataset.ready = "1";
      } catch {
        if (rendered.current.get(index) === entry) rendered.current.delete(index);
      }
    },
    [doc, pageWidth, sizes],
  );

  const releaseFar = useCallback((center: number) => {
    for (const [index, entry] of rendered.current) {
      if (Math.abs(index - center) > KEEP_RENDERED) {
        entry.task?.cancel();
        rendered.current.delete(index);
        const canvas = pageEls.current[index]?.querySelector("canvas");
        if (canvas) {
          canvas.width = 0;
          canvas.height = 0;
          delete canvas.dataset.ready;
        }
      }
    }
  }, []);

  // ---- Which pages are on screen → draw them, and track the current page
  useEffect(() => {
    if (!doc || !scroller.current) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const i = Number((e.target as HTMLElement).dataset.index);
          if (e.isIntersecting) {
            visible.current.add(i);
            void renderPage(i);
          } else visible.current.delete(i);
        }
      },
      { root: scroller.current, rootMargin: "1200px 0px" },
    );
    pageEls.current.slice(0, pages).forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, [doc, pages, renderPage]);

  // Re-render visible pages after a zoom / resize.
  useEffect(() => {
    if (!doc) return;
    rendered.current.forEach((entry) => entry.task?.cancel());
    rendered.current.clear();
    const t = setTimeout(() => visible.current.forEach((i) => void renderPage(i)), 120);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageWidth, doc]);

  const onScroll = useCallback(() => {
    const el = scroller.current;
    if (!el || !pages) return;
    const mid = el.scrollTop + el.clientHeight * 0.35;
    let lo = 0;
    let hi = pages - 1;
    while (lo < hi) {
      const m = Math.ceil((lo + hi) / 2);
      if ((pageEls.current[m]?.offsetTop ?? 0) <= mid) lo = m;
      else hi = m - 1;
    }
    if (lo + 1 !== page) {
      setPage(lo + 1);
      releaseFar(lo);
    }
  }, [pages, page, releaseFar]);

  const goTo = useCallback(
    (target: number, smooth = true) => {
      const n = Math.max(1, Math.min(pages || 1, target));
      const el = pageEls.current[n - 1];
      if (el && scroller.current) scroller.current.scrollTo({ top: el.offsetTop - 16, behavior: smooth ? "smooth" : "auto" });
    },
    [pages],
  );

  // Open where the reader stopped last time.
  useEffect(() => {
    if (!doc || restored.current) return;
    restored.current = true;
    if (initialPage > 1) requestAnimationFrame(() => goTo(initialPage, false));
  }, [doc, initialPage, goTo]);

  // ---- Save progress (owners only), gently
  useEffect(() => {
    if (sample || !pages) return;
    const t = setTimeout(() => {
      void fetch(`/api/read/${bookId}/progress`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ page, pages }),
        keepalive: true,
      }).catch(() => undefined);
    }, 1500);
    return () => clearTimeout(t);
  }, [page, pages, bookId, sample]);

  // ---- Keyboard, no saving / printing / copying
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (mod && ["s", "p", "c", "a"].includes(e.key.toLowerCase())) {
        e.preventDefault();
        return;
      }
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      if (["ArrowRight", "PageDown"].includes(e.key)) {
        e.preventDefault();
        goTo(page + 1);
      } else if (["ArrowLeft", "PageUp"].includes(e.key)) {
        e.preventDefault();
        goTo(page - 1);
      } else if (e.key === "+" || e.key === "=") setZoom((z) => Math.min(3, +(z + 0.15).toFixed(2)));
      else if (e.key === "-") setZoom((z) => Math.max(0.5, +(z - 0.15).toFixed(2)));
      else if (e.key === "Home") goTo(1);
      else if (e.key === "End") goTo(pages);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goTo, page, pages]);

  useEffect(() => {
    const onFs = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.().catch(() => undefined);
  };

  const style = THEME_STYLE[theme];
  const progress = pages ? Math.round((page / pages) * 100) : 0;
  const nextTheme: Record<Theme, Theme> = { light: "sepia", sepia: "dark", dark: "light" };
  const ThemeIcon = theme === "light" ? Sun : theme === "sepia" ? Coffee : Moon;

  const watermarkTile = useMemo(() => {
    const text = `${watermark} · Maekandex Bookstore`;
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='420' height='260'><text x='0' y='150' transform='rotate(-28 210 130)' font-family='Arial' font-size='15' fill='rgb(91,42,74)' fill-opacity='0.07'>${text.replace(/[<&>'"]/g, "")}</text></svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  }, [watermark]);

  const barBtn = "flex size-10 items-center justify-center rounded-xl transition hover:bg-black/5 disabled:opacity-30";

  return (
    <div className={`reader-root fixed inset-0 flex select-none flex-col ${style.bg}`} onContextMenu={(e) => e.preventDefault()}>
      {/* Top bar */}
      <header
        className={`absolute inset-x-0 top-0 z-30 flex items-center gap-2 border-b px-2 py-2 backdrop-blur-xl transition-transform duration-300 sm:px-4 ${style.bar} ${chrome ? "" : "-translate-y-full"}`}
      >
        <Link href={backHref} className={barBtn} aria-label="Back">
          <ArrowLeft className="size-5" />
        </Link>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold sm:text-base">{title}</p>
          <p className="text-xs opacity-60">{sample ? "Free sample" : pages ? `${progress}% read` : "Opening…"}</p>
        </div>
        {outline.length > 0 && (
          <button type="button" onClick={() => setTocOpen(true)} className={barBtn} aria-label="Contents">
            <List className="size-5" />
          </button>
        )}
        <div className="hidden items-center sm:flex">
          <button type="button" onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.15).toFixed(2)))} className={barBtn} aria-label="Zoom out">
            <Minus className="size-4.5" />
          </button>
          <button type="button" onClick={() => setZoom(1)} className="h-10 min-w-14 rounded-xl px-2 text-sm font-bold hover:bg-black/5" aria-label="Fit width">
            {Math.round(zoom * 100)}%
          </button>
          <button type="button" onClick={() => setZoom((z) => Math.min(3, +(z + 0.15).toFixed(2)))} className={barBtn} aria-label="Zoom in">
            <Plus className="size-4.5" />
          </button>
        </div>
        <button type="button" onClick={() => setTheme(nextTheme[theme])} className={barBtn} aria-label={`Theme: ${theme}`} title="Light / Sepia / Dark">
          <ThemeIcon className="size-5" />
        </button>
        <button type="button" onClick={toggleFullscreen} className={`${barBtn} hidden sm:flex`} aria-label="Full screen">
          {fullscreen ? <Minimize className="size-5" /> : <Maximize className="size-5" />}
        </button>
        {sample && (
          <Link href={buyHref} className="ml-1 inline-flex h-10 items-center gap-2 rounded-xl bg-academy-discount px-3 text-sm font-black text-academy-discount-fg sm:px-4">
            <ShoppingBag className="size-4" /> <span className="hidden sm:inline">Buy</span> {priceLabel}
          </Link>
        )}
      </header>

      {/* Pages */}
      <div
        ref={scroller}
        onScroll={onScroll}
        onClick={(e) => {
          if ((e.target as HTMLElement).closest("a,button")) return;
          setChrome((c) => !c);
        }}
        className="flex-1 overflow-auto overscroll-contain pb-28 pt-20"
      >
        {!doc && !error && (
          <div className="flex h-full flex-col items-center justify-center gap-5">
            <div className="page-loader" aria-hidden>
              <span className="page-loader__base page-loader__base--left" />
              <span className="page-loader__base page-loader__base--right" />
              <span className="page-loader__page" />
              <span className="page-loader__page" />
              <span className="page-loader__page" />
            </div>
            <p className={`text-sm font-semibold ${theme === "dark" ? "text-white/60" : "text-heading-deep/60"}`}>
              Opening your book{loaded ? ` · ${loaded}%` : "…"}
            </p>
          </div>
        )}

        {error && (
          <div className="mx-auto mt-10 max-w-md rounded-3xl bg-white p-8 text-center shadow-xl">
            <p className="text-xl font-black text-heading-deep">{error === "forbidden" ? "This book isn't in your library" : "We couldn't open this book"}</p>
            <p className="mt-2 text-sm text-gray-600">
              {error === "forbidden"
                ? "Sign in with the email you bought it with, or get your copy from the store."
                : "Check your connection and try again. If it keeps happening, contact us."}
            </p>
            <div className="mt-6 flex flex-col gap-2">
              <button type="button" onClick={() => location.reload()} className="h-12 rounded-2xl bg-heading-deep font-bold text-white">
                Try again
              </button>
              <Link href={buyHref} className="text-sm font-semibold text-brand hover:underline">
                Go to the book page
              </Link>
            </div>
          </div>
        )}

        {doc && (
          <div className="mx-auto flex flex-col items-center gap-4 px-3" style={{ width: pageWidth + 24, maxWidth: zoom > 1 ? "none" : "100%" }}>
            {Array.from({ length: pages }, (_, i) => (
              <div
                key={i}
                ref={(el) => {
                  pageEls.current[i] = el;
                }}
                data-index={i}
                className="relative overflow-hidden rounded-sm bg-white shadow-[0_10px_30px_-12px_rgba(0,0,0,0.35)]"
                style={{ width: pageWidth, height: heightOf(i), filter: style.filter }}
              >
                <canvas className="block h-full w-full" />
                <div aria-hidden className="pointer-events-none absolute inset-0" style={{ backgroundImage: watermarkTile }} />
                <span className="pointer-events-none absolute bottom-2 right-3 text-[10px] font-semibold text-black/25">{i + 1}</span>
              </div>
            ))}

            {sample && (
              <div className="my-8 w-full max-w-xl rounded-3xl bg-[#2a1222] p-8 text-center text-white shadow-2xl">
                <p className="text-xs font-bold uppercase tracking-[0.25em] text-academy-discount">End of the free sample</p>
                <p className="mt-3 text-2xl font-black">Enjoying {title}?</p>
                <p className="mt-2 text-white/70">Get the full book and keep reading right where you stopped.</p>
                <Link href={buyHref} className="mt-6 inline-flex h-12 items-center gap-2 rounded-2xl bg-academy-discount px-6 font-black text-academy-discount-fg">
                  <ShoppingBag className="size-4" /> Buy for {priceLabel}
                </Link>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom bar: page controls + progress */}
      {doc && (
        <footer className={`absolute inset-x-0 bottom-0 z-30 border-t backdrop-blur-xl transition-transform duration-300 ${style.bar} ${chrome ? "" : "translate-y-full"}`}>
          <div className="h-1 w-full bg-black/5">
            <div className="h-full bg-gradient-to-r from-academy-discount via-brand-magenta to-brand transition-[width] duration-300" style={{ width: `${progress}%` }} />
          </div>
          <div className="mx-auto flex max-w-xl items-center justify-between gap-3 px-3 py-2">
            <button type="button" onClick={() => goTo(page - 1)} disabled={page <= 1} className={barBtn} aria-label="Previous page">
              <ChevronLeft className="size-5" />
            </button>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const n = Number(jump);
                if (n) goTo(n);
                setJump("");
              }}
              className="flex items-center gap-2 text-sm font-semibold"
            >
              <span className="opacity-60">Page</span>
              <input
                value={jump}
                onChange={(e) => setJump(e.target.value.replace(/\D/g, ""))}
                placeholder={String(page)}
                inputMode="numeric"
                aria-label="Go to page"
                className="h-9 w-14 rounded-lg border border-current/15 bg-transparent text-center font-bold outline-none placeholder:opacity-100 placeholder:text-current focus:border-brand"
              />
              <span className="opacity-60">of {pages}</span>
            </form>
            <button type="button" onClick={() => goTo(page + 1)} disabled={page >= pages} className={barBtn} aria-label="Next page">
              <ChevronRight className="size-5" />
            </button>
          </div>
        </footer>
      )}

      {/* Contents drawer */}
      {tocOpen && (
        <div className="fixed inset-0 z-40" role="dialog" aria-modal="true" aria-label="Contents">
          <button type="button" aria-label="Close" className="absolute inset-0 bg-black/40" onClick={() => setTocOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-[86%] max-w-sm overflow-y-auto bg-white p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-lg font-black text-heading-deep">Contents</p>
              <button type="button" onClick={() => setTocOpen(false)} className="rounded-xl p-2 hover:bg-glass-soft" aria-label="Close">
                <X className="size-5" />
              </button>
            </div>
            <ul className="space-y-0.5">
              {outline.map((item, i) => (
                <li key={i}>
                  <button
                    type="button"
                    onClick={() => {
                      setTocOpen(false);
                      if (item.page) goTo(item.page);
                    }}
                    className={`flex w-full items-baseline justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-glass-soft ${item.page === page ? "bg-glass-soft font-bold text-heading-deep" : "text-gray-700"}`}
                    style={{ paddingLeft: 12 + item.depth * 16 }}
                  >
                    <span>{item.title}</span>
                    <span className="shrink-0 text-xs text-gray-400">{item.page}</span>
                  </button>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      )}
    </div>
  );
}
