import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  Eye,
  FileText,
  Lock,
  ShieldCheck,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import PdfLoadingProgress from "./PdfLoadingProgress";

function drawSmallCanvasWatermark(ctx, width, height, line1, line2, orderCode = "") {
  if (!ctx || (!line1 && !line2 && !orderCode)) return;
  ctx.save();
  ctx.fillStyle = "rgba(18, 54, 91, 0.14)";
  ctx.font = "600 10.5px Arial, Helvetica, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const positions = [
    [width * 0.28, height * 0.23],
    [width * 0.72, height * 0.42],
    [width * 0.28, height * 0.63],
    [width * 0.72, height * 0.82],
  ];

  for (const [x, y] of positions) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-Math.PI / 7);
    if (line1 && line2) {
      ctx.fillText(line1, 0, -7);
      ctx.fillText(line2, 0, 7);
    } else {
      ctx.fillText(line1 || line2, 0, 0);
    }
    ctx.restore();
  }

  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(18, 54, 91, 0.24)";
  ctx.font = "700 9.5px Arial, Helvetica, sans-serif";
  const footerText = [orderCode, line1, line2].filter(Boolean).join(" · ");
  ctx.fillText(footerText, 10, Math.max(14, height - 10));
  ctx.restore();
}

export default function ProtectedNoteReader({
  open,
  title,
  viewUrl,
  fileFormat = "pdf",
  watermark,
  onClose,
}) {
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState(1);
  const [statusText, setStatusText] = useState("Unlocking your notes...");
  const [byteProgress, setByteProgress] = useState({ loaded: 0, total: 0 });
  const [error, setError] = useState("");
  const [numPages, setNumPages] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [privacyPaused, setPrivacyPaused] = useState(false);
  const [zipChapters, setZipChapters] = useState([]);
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);

  const pdfDocRef = useRef(null);
  const zipDataRef = useRef(null);
  const pageContainerRefs = useRef([]);
  const canvasRefs = useRef([]);
  const renderedMetaRef = useRef(new Map());
  const scrollContainerRef = useRef(null);

  const wmOrder = watermark?.orderNumber || "PAID-ORDER";
  const wmName = watermark?.buyerName || "Verified Student";
  const wmEmail = watermark?.buyerEmail || "";
  const wmPhone = watermark?.buyerPhone || watermark?.phoneHint || "";
  const watermarkLine1 = [wmName, wmPhone].filter(Boolean).join(" · ");
  const watermarkLine2 = wmEmail;
  const watermarkLabel = [watermarkLine1, watermarkLine2].filter(Boolean).join(" | ");

  // Body print-lock + keyboard / visibility anti-piracy shield while reader is open
  useEffect(() => {
    if (!open) return undefined;

    document.body.classList.add("protected-reader-open");

    const onKeyDown = (e) => {
      const key = String(e.key || "").toLowerCase();
      const ctrlOrCmd = e.ctrlKey || e.metaKey;
      const isDevToolsShortcut =
        e.key === "F12" ||
        (ctrlOrCmd && e.shiftKey && (key === "i" || key === "j" || key === "c")) ||
        (e.metaKey && e.altKey && (key === "i" || key === "j" || key === "c"));
      const isSavePrintCopy =
        ctrlOrCmd && (key === "s" || key === "p" || key === "u" || key === "c" || key === "a");

      if (isDevToolsShortcut || isSavePrintCopy) {
        e.preventDefault();
        e.stopPropagation();
      }
      if (e.key === "PrintScreen") {
        setPrivacyPaused(true);
      }
    };

    const onBeforePrint = () => setPrivacyPaused(true);
    const onDragStart = (e) => e.preventDefault();
    const onVisibilityChange = () => {
      if (document.hidden) setPrivacyPaused(true);
    };

    const onWindowBlur = () => setPrivacyPaused(true);
    const onWindowFocus = () => setPrivacyPaused(false);

    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("beforeprint", onBeforePrint);
    document.addEventListener("dragstart", onDragStart, true);
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("blur", onWindowBlur);
    window.addEventListener("focus", onWindowFocus);

    return () => {
      document.body.classList.remove("protected-reader-open");
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("beforeprint", onBeforePrint);
      document.removeEventListener("dragstart", onDragStart, true);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("blur", onWindowBlur);
      window.removeEventListener("focus", onWindowFocus);
      setPrivacyPaused(false);
    };
  }, [open]);

  // Load PDF (or unpack ZIP chapters in browser memory)
  useEffect(() => {
    if (!open || !viewUrl) return undefined;

    let cancelled = false;
    let hasExactTotal = false;
    setLoading(true);
    setProgress(2);
    setStatusText("Preparing your protected notes...");
    setByteProgress({ loaded: 0, total: 0 });
    setError("");
    setNumPages(0);
    setZoom(1);
    setZipChapters([]);
    setActiveChapterIdx(0);
    pdfDocRef.current?.destroy?.();
    pdfDocRef.current = null;
    zipDataRef.current = null;
    renderedMetaRef.current.clear();

    const fallbackTimer = setInterval(() => {
      if (cancelled || hasExactTotal) return;
      setProgress((prev) => (prev < 82 ? prev + 2 : prev));
    }, 350);

    async function readResponseWithProgress(response, onChunk) {
      const contentLength = Number(response.headers.get("content-length") || 0);
      if (!response.body?.getReader) {
        const ab = await response.arrayBuffer();
        onChunk(ab.byteLength, ab.byteLength);
        return new Uint8Array(ab);
      }

      const reader = response.body.getReader();
      const chunks = [];
      let loaded = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (cancelled) {
          try {
            await reader.cancel();
          } catch {
            // Ignore cancel errors
          }
          return new Uint8Array(0);
        }
        if (value) {
          chunks.push(value);
          loaded += value.length;
          onChunk(loaded, contentLength);
        }
      }

      const merged = new Uint8Array(loaded);
      let offset = 0;
      for (const chunk of chunks) {
        merged.set(chunk, offset);
        offset += chunk.length;
      }
      return merged;
    }

    async function initReader() {
      try {
        const cleanPath = String(viewUrl).split("?")[0].toLowerCase();
        const isZip = fileFormat === "zip" || cleanPath.endsWith(".zip");

        if (isZip) {
          setProgress(6);
          setStatusText("Downloading notes bundle...");
          const [zipRes, JSZipMod] = await Promise.all([
            fetch(viewUrl, { mode: "cors", credentials: "omit" }),
            import("jszip"),
          ]);
          if (!zipRes.ok) {
            throw new Error("Could not load notes bundle. Please refresh your access link.");
          }
          const buf = await readResponseWithProgress(zipRes, (loaded, total) => {
            if (cancelled) return;
            if (total > 0) {
              hasExactTotal = true;
              setByteProgress({ loaded, total });
              setProgress(Math.min(88, Math.max(8, Math.round((loaded / total) * 85))));
            } else if (loaded > 0) {
              setByteProgress((prev) => ({ loaded, total: prev.total }));
            }
          });
          if (cancelled) return;
          setProgress(92);
          setStatusText("Extracting PDF chapters...");
          const JSZip = JSZipMod.default || JSZipMod;
          const archive = await JSZip.loadAsync(buf);
          const entries = Object.values(archive.files)
            .filter((f) => !f.dir && f.name.toLowerCase().endsWith(".pdf"))
            .sort((a, b) =>
              a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" })
            );

          if (entries.length === 0) {
            throw new Error("No PDF documents found inside this ZIP bundle.");
          }

          zipDataRef.current = entries;
          setProgress(96);
          setZipChapters(
            entries.map((entry, idx) => ({
              index: idx,
              name: entry.name.split("/").pop() || `Chapter ${idx + 1}.pdf`,
            }))
          );
          return;
        }

        setProgress(8);
        setStatusText("Downloading protected PDF...");
        const [pdfjsLib, workerMod] = await Promise.all([
          import("pdfjs-dist"),
          import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
        ]);
        if (cancelled) return;
        pdfjsLib.GlobalWorkerOptions.workerSrc = workerMod.default;

        const loadingTask = pdfjsLib.getDocument({
          url: viewUrl,
          withCredentials: false,
          disableAutoFetch: true,
          disableStream: false,
          isEvalSupported: false,
        });
        loadingTask.onProgress = ({ loaded, total }) => {
          if (cancelled) return;
          if (total > 0) {
            hasExactTotal = true;
            setByteProgress({ loaded, total });
            setProgress(Math.min(97, Math.max(10, Math.round((loaded / total) * 95))));
          } else if (loaded > 0) {
            setByteProgress((prev) => ({ loaded, total: prev.total }));
          }
        };
        const pdfDoc = await loadingTask.promise;
        if (cancelled) {
          pdfDoc.destroy?.();
          return;
        }
        setProgress(100);
        pdfDocRef.current = pdfDoc;
        setNumPages(pdfDoc.numPages);
        setLoading(false);
      } catch (err) {
        if (!cancelled) {
          const rawMsg = String(err?.message || "");
          const friendlyError = /403|expired|unexpected server response/i.test(rawMsg)
            ? "Your 15-minute viewing session expired. Re-open with your Order ID on Find My Order to refresh secure access."
            : rawMsg || "Unable to open notes reader. Please try again.";
          setError(friendlyError);
          setLoading(false);
        }
      } finally {
        clearInterval(fallbackTimer);
      }
    }

    initReader();

    return () => {
      cancelled = true;
      clearInterval(fallbackTimer);
      pdfDocRef.current?.destroy?.();
      pdfDocRef.current = null;
      zipDataRef.current = null;
      renderedMetaRef.current.clear();
    };
  }, [open, viewUrl, fileFormat]);

  // Load selected chapter PDF when viewing a ZIP bundle
  useEffect(() => {
    if (!open || zipChapters.length === 0 || !zipDataRef.current) return undefined;
    const targetEntry = zipDataRef.current[activeChapterIdx];
    if (!targetEntry) return undefined;

    let cancelled = false;
    setLoading(true);
    setProgress(50);
    setStatusText("Opening chapter PDF...");
    setByteProgress({ loaded: 0, total: 0 });
    setError("");
    setNumPages(0);
    renderedMetaRef.current.clear();
    pdfDocRef.current?.destroy?.();
    pdfDocRef.current = null;

    async function loadZipChapter() {
      try {
        const [bytes, pdfjsLib, workerMod] = await Promise.all([
          targetEntry.async("uint8array"),
          import("pdfjs-dist"),
          import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
        ]);
        if (cancelled) return;
        setProgress(88);
        pdfjsLib.GlobalWorkerOptions.workerSrc = workerMod.default;

        const pdfDoc = await pdfjsLib.getDocument({ data: bytes, isEvalSupported: false }).promise;
        if (cancelled) {
          pdfDoc.destroy?.();
          return;
        }
        setProgress(100);
        pdfDocRef.current = pdfDoc;
        setNumPages(pdfDoc.numPages);
        setLoading(false);
        scrollContainerRef.current?.scrollTo({ top: 0, behavior: "auto" });
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Could not open chapter PDF.");
          setLoading(false);
        }
      }
    }

    loadZipChapter();

    return () => {
      cancelled = true;
    };
  }, [open, zipChapters, activeChapterIdx]);

  // Lazy-render pages near the viewport with baked-in small buyer watermark
  useEffect(() => {
    if (!open || loading || numPages === 0 || !pdfDocRef.current) return undefined;

    let cancelled = false;
    renderedMetaRef.current.clear();
    const activeTasks = new Map();

    async function renderPage(pageNum) {
      const pdfDoc = pdfDocRef.current;
      const canvas = canvasRefs.current[pageNum - 1];
      if (!pdfDoc || !canvas || cancelled) return;

      const renderKey = `${zoom}-${activeChapterIdx}`;
      if (renderedMetaRef.current.get(pageNum) === renderKey) return;

      try {
        const page = await pdfDoc.getPage(pageNum);
        if (cancelled) return;

        const containerWidth = Math.max(
          260,
          (scrollContainerRef.current?.clientWidth || 760) - 28
        );
        const targetWidth = Math.min(containerWidth, 880);
        const unscaled = page.getViewport({ scale: 1 });
        const fitScale = (targetWidth / unscaled.width) * zoom;
        const viewport = page.getViewport({ scale: fitScale });
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const prevTask = activeTasks.get(pageNum);
        if (prevTask) {
          try {
            prevTask.cancel();
          } catch {
            // Ignore cancelled task
          }
        }

        const task = page.render({ canvasContext: ctx, viewport });
        activeTasks.set(pageNum, task);
        await task.promise;
        if (cancelled) return;

        drawSmallCanvasWatermark(
          ctx,
          viewport.width,
          viewport.height,
          watermarkLine1,
          watermarkLine2,
          wmOrder
        );
        renderedMetaRef.current.set(pageNum, renderKey);
      } catch {
        // Ignore cancelled/aborted page renders
      }
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const p = Number(entry.target.getAttribute("data-page-num"));
            if (p >= 1 && p <= numPages) {
              renderPage(p);
              if (p + 1 <= numPages) renderPage(p + 1);
            }
          }
        }
      },
      {
        root: scrollContainerRef.current,
        rootMargin: "350px 0px",
        threshold: 0.01,
      }
    );

    for (let i = 1; i <= numPages; i += 1) {
      const el = pageContainerRefs.current[i - 1];
      if (el) observer.observe(el);
    }

    // Eagerly render first 2 pages right away
    renderPage(1);
    if (numPages >= 2) renderPage(2);

    return () => {
      cancelled = true;
      observer.disconnect();
      activeTasks.forEach((task) => {
        try {
          task.cancel();
        } catch {
          // Ignore
        }
      });
    };
  }, [open, loading, numPages, zoom, activeChapterIdx, watermarkLabel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#06182c]/90 backdrop-blur-xs flex flex-col select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Protected View-Only Notes Reader"
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Top Protected Reader Header */}
      <header className="bg-navy-deep text-white px-3 sm:px-6 py-3 border-b border-[#1f4d80] flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="min-w-0 flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-lg bg-[#16a34a] text-white grid place-items-center shrink-0">
            <BookOpen className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-medgold">
              <Lock className="w-3 h-3" />
              <span>View-Only Protected Reader</span>
              <span className="bg-white/15 text-white px-2 py-0.5 rounded-full">
                Order: {wmOrder}
              </span>
            </div>
            <h2 className="text-[14px] sm:text-[16px] font-extrabold truncate mt-0.5">
              {title || "Purchased Nursing Notes"}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1 bg-white/10 rounded-lg p-1 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.75, +(z - 0.2).toFixed(2)))}
              disabled={loading || zoom <= 0.75}
              aria-label="Zoom out"
              className="p-1.5 rounded hover:bg-white/15 cursor-pointer disabled:opacity-40"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="w-10 text-center">{Math.round(zoom * 100)}%</span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2, +(z + 0.2).toFixed(2)))}
              disabled={loading || zoom >= 2}
              aria-label="Zoom in"
              className="p-1.5 rounded hover:bg-white/15 cursor-pointer disabled:opacity-40"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close reader"
            className="bg-white/15 hover:bg-white/25 text-white p-2 rounded-full cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Info + Chapter Selector (if ZIP bundle) */}
      <div className="bg-[#eff6fc] border-b border-[#cfe1f0] px-3 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-[11.5px] shrink-0">
        <div className="flex items-center gap-2 font-bold text-navy">
          <ShieldCheck className="w-4 h-4 text-[#16a34a] shrink-0" />
          <span>
            {numPages > 0
              ? `${numPages} ${numPages === 1 ? "Page" : "Pages"} · Unlimited View Access via Order ID`
              : `Loading protected notes... ${progress}%`}
          </span>
        </div>

        {zipChapters.length > 1 && (
          <div className="flex items-center gap-2">
            <FileText className="w-3.5 h-3.5 text-medblue shrink-0" />
            <select
              value={activeChapterIdx}
              onChange={(e) => setActiveChapterIdx(Number(e.target.value))}
              aria-label="Select chapter PDF"
              className="px-2.5 py-1 border border-[#c5dbf0] bg-white rounded-lg text-[12px] font-bold text-navy max-w-[240px]"
            >
              {zipChapters.map((ch) => (
                <option key={ch.index} value={ch.index}>
                  {ch.index + 1}. {ch.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="text-[10.5px] font-semibold text-[#476785] hidden md:block truncate max-w-[360px]">
          {[wmName, wmPhone, wmEmail].filter(Boolean).join(" · ")}
        </div>
      </div>

      {/* Main Scrollable Canvas Viewer */}
      <div
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto bg-[#dce7f2] p-3 sm:p-5 space-y-4 relative"
      >
        {loading ? (
          <div className="py-16 px-3 flex items-center justify-center">
            <PdfLoadingProgress
              progress={progress}
              statusText={statusText}
              loadedBytes={byteProgress.loaded}
              totalBytes={byteProgress.total}
              accentClass="bg-[#16a34a]"
            />
          </div>
        ) : error ? (
          <div className="max-w-[500px] mx-auto my-10 bg-white border border-[#f8c7d4] rounded-2xl p-6 text-center text-[#9e1c40]">
            <AlertCircle className="w-8 h-8 mx-auto mb-2" />
            <p className="font-bold text-[15px] mb-1">Could not open notes</p>
            <p className="text-[12.5px] opacity-85">{error}</p>
          </div>
        ) : (
          Array.from({ length: numPages }, (_, idx) => (
            <div
              key={`${activeChapterIdx}-${idx}`}
              ref={(el) => {
                pageContainerRefs.current[idx] = el;
              }}
              data-page-num={idx + 1}
              className="relative bg-white rounded-lg shadow-md overflow-hidden mx-auto w-fit border border-[#c7dbed] min-h-[220px]"
            >
              <canvas
                ref={(el) => {
                  canvasRefs.current[idx] = el;
                }}
                onContextMenu={(e) => e.preventDefault()}
                draggable={false}
                className="block max-w-full"
              />
              <div className="bg-[#f7fbff] border-t border-[#e5eff8] px-3 py-1 text-[10.5px] font-bold text-medmuted flex items-center justify-between gap-4">
                <span>
                  Page {idx + 1} of {numPages}
                </span>
                <span className="opacity-75 truncate">{wmName}</span>
              </div>
            </div>
          ))
        )}

        {/* Privacy curtain when browser loses focus */}
        {privacyPaused && !loading && !error && (
          <div
            onClick={() => setPrivacyPaused(false)}
            className="fixed inset-x-0 bottom-0 top-[62px] z-20 bg-[#081c30]/75 backdrop-blur-md flex flex-col items-center justify-center p-6 text-white text-center cursor-pointer"
          >
            <Eye className="w-9 h-9 text-medgold mb-2" />
            <div className="text-[17px] font-extrabold mb-1">
              Reading Paused for Privacy
            </div>
            <p className="text-[12.5px] text-[#d5e8fa] max-w-[340px]">
              Tap anywhere inside this window to resume viewing your watermarked
              notes.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
