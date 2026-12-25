import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Eye,
  Lock,
  ShoppingBag,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import PdfLoadingProgress from "./PdfLoadingProgress";
import { getNoteTypeMeta } from "../utils/noteTypes";
import { parseJsonSafe } from "../utils/storage";

export default function SamplePreviewModal({ note, onClose, onBuy }) {
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState(1);
  const [statusText, setStatusText] = useState("Preparing sample preview...");
  const [byteProgress, setByteProgress] = useState({ loaded: 0, total: 0 });
  const [error, setError] = useState("");
  const [pageCount, setPageCount] = useState(0);
  const [zoom, setZoom] = useState(1);
  const pdfDocRef = useRef(null);
  const canvasRefs = useRef([]);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!note) return undefined;

    document.body.classList.add("protected-reader-open");
    const onKeyDown = (e) => {
      const key = String(e.key || "").toLowerCase();
      const ctrlOrCmd = e.ctrlKey || e.metaKey;
      if (
        e.key === "F12" ||
        (ctrlOrCmd && (key === "s" || key === "p" || key === "u")) ||
        (ctrlOrCmd && e.shiftKey && (key === "i" || key === "j" || key === "c"))
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("keydown", onKeyDown, true);

    let cancelled = false;
    let hasExactTotal = false;
    setLoading(true);
    setProgress(2);
    setStatusText("Preparing sample preview...");
    setByteProgress({ loaded: 0, total: 0 });
    setError("");
    setPageCount(0);
    setZoom(1);
    pdfDocRef.current = null;
    canvasRefs.current = [];

    const fallbackTimer = setInterval(() => {
      if (cancelled || hasExactTotal) return;
      setProgress((prev) => (prev < 82 ? prev + 3 : prev));
    }, 350);

    async function loadSamplePdf() {
      try {
        const endpoint = note.samplePdfUrl?.startsWith("/api/notes/")
          ? `${note.samplePdfUrl}?mode=json`
          : `/api/notes/${encodeURIComponent(note.slug)}/sample?mode=json`;

        setProgress(6);
        const res = await fetch(endpoint);
        const data = await parseJsonSafe(res);
        if (!res.ok || !data.url) {
          throw new Error(data.error || "Sample preview is unavailable right now.");
        }

        if (cancelled) return;
        setProgress((prev) => Math.max(prev, 12));
        setStatusText("Downloading sample PDF...");

        const [pdfjsLib, workerMod] = await Promise.all([
          import("pdfjs-dist"),
          import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
        ]);

        if (cancelled) return;
        pdfjsLib.GlobalWorkerOptions.workerSrc = workerMod.default;

        const loadingTask = pdfjsLib.getDocument({
          url: data.url,
          withCredentials: false,
          isEvalSupported: false,
        });
        loadingTask.onProgress = ({ loaded, total }) => {
          if (cancelled) return;
          if (total > 0) {
            hasExactTotal = true;
            setByteProgress({ loaded, total });
            const pct = Math.min(97, Math.max(12, Math.round((loaded / total) * 95)));
            setProgress(pct);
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
        setPageCount(Math.min(pdfDoc.numPages, 5));
        setLoading(false);
      } catch (err) {
        if (!cancelled) {
          setError(
            err.message || "Could not load sample PDF preview. Please try again."
          );
          setLoading(false);
        }
      } finally {
        clearInterval(fallbackTimer);
      }
    }

    loadSamplePdf();

    return () => {
      cancelled = true;
      document.body.classList.remove("protected-reader-open");
      window.removeEventListener("keydown", onKeyDown, true);
      clearInterval(fallbackTimer);
      pdfDocRef.current?.destroy?.();
      pdfDocRef.current = null;
    };
  }, [note]);

  useEffect(() => {
    if (!pdfDocRef.current || pageCount === 0) return undefined;

    let cancelled = false;
    const renderTasks = [];

    async function renderPages() {
      const pdfDoc = pdfDocRef.current;
      const containerWidth = Math.max(
        260,
        (containerRef.current?.clientWidth || 560) - 24
      );
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      for (let i = 1; i <= pageCount; i += 1) {
        const canvas = canvasRefs.current[i - 1];
        if (!canvas || cancelled) continue;

        const page = await pdfDoc.getPage(i);
        if (cancelled) return;

        const unscaledViewport = page.getViewport({ scale: 1 });
        const fitScale = (containerWidth / unscaledViewport.width) * zoom;
        const viewport = page.getViewport({ scale: fitScale });

        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        const ctx = canvas.getContext("2d");
        if (!ctx) continue;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const task = page.render({ canvasContext: ctx, viewport });
        renderTasks.push(task);
        await task.promise.catch(() => {});
      }
    }

    renderPages();

    return () => {
      cancelled = true;
      renderTasks.forEach((t) => {
        try {
          t.cancel();
        } catch {
          // Ignore already completed render tasks
        }
      });
    };
  }, [pageCount, zoom]);

  if (!note) return null;

  const typeMeta = getNoteTypeMeta(note.noteType);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#081c30]/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sample-preview-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`bg-white rounded-t-[20px] sm:rounded-[16px] max-w-[740px] w-full shadow-2xl border-2 ${typeMeta.cardBorder} flex flex-col max-h-[92dvh] overflow-hidden select-none`}
        onContextMenu={(e) => e.preventDefault()}
      >
        {/* Top Colored Header */}
        <div
          className={`${typeMeta.accentBar} text-white px-4 sm:px-6 py-3 flex items-center justify-between gap-2 shrink-0`}
        >
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1 text-[9.5px] tracking-[1.5px] uppercase opacity-95 font-bold">
              <Eye className="w-3 h-3" />
              FREE SAMPLE PREVIEW (VIEW ONLY)
            </span>
            <h2
              id="sample-preview-title"
              className="text-[15px] sm:text-[18px] font-extrabold truncate"
            >
              {note.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sample preview"
            className="text-white bg-white/20 hover:bg-white/30 p-1.5 rounded-full cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sub-toolbar with View-Only Notice + Zoom Controls */}
        <div className="bg-[#f4f9ff] border-b border-[#dce9f5] px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-[11.5px] shrink-0">
          <span className="inline-flex items-center gap-1.5 font-bold text-navy">
            <Lock className="w-3.5 h-3.5 text-medblue" />
            <span>
              Preview only ·{" "}
              {pageCount > 0
                ? `${pageCount} Sample Pages`
                : `Loading sample... ${progress}%`}
            </span>
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.75, +(z - 0.2).toFixed(2)))}
              disabled={loading || zoom <= 0.75}
              aria-label="Zoom out"
              className="p-1.5 rounded-lg bg-white border border-[#cfe1f0] text-navy hover:bg-[#eaf4fb] cursor-pointer disabled:opacity-40"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="font-bold text-navy w-11 text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2, +(z + 0.2).toFixed(2)))}
              disabled={loading || zoom >= 2}
              aria-label="Zoom in"
              className="p-1.5 rounded-lg bg-white border border-[#cfe1f0] text-navy hover:bg-[#eaf4fb] cursor-pointer disabled:opacity-40"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Scrollable View-Only Canvas Pages */}
        <div
          ref={containerRef}
          className="flex-1 overflow-y-auto bg-[#e5eef7] p-3 sm:p-4 space-y-3"
        >
          {loading ? (
            <div className="py-12 px-2 flex items-center justify-center">
              <PdfLoadingProgress
                progress={progress}
                statusText={statusText}
                loadedBytes={byteProgress.loaded}
                totalBytes={byteProgress.total}
                accentClass="bg-medblue"
              />
            </div>
          ) : error ? (
            <div className="bg-white border border-[#f8c7d4] rounded-xl p-6 text-center text-[#9e1c40]">
              <AlertCircle className="w-7 h-7 mx-auto mb-2" />
              <p className="text-[13px] font-bold mb-1">
                Unable to load sample preview
              </p>
              <p className="text-[12px] opacity-85">{error}</p>
            </div>
          ) : (
            Array.from({ length: pageCount }, (_, index) => (
              <div
                key={index}
                className="relative bg-white rounded-lg shadow-md overflow-hidden mx-auto w-fit border border-[#cddfec]"
              >
                <canvas
                  ref={(el) => {
                    canvasRefs.current[index] = el;
                  }}
                  onContextMenu={(e) => e.preventDefault()}
                  className="block max-w-full"
                />
                <div className="bg-[#f7fbff] border-t border-[#e5eff8] px-3 py-1 text-[10.5px] font-bold text-medmuted text-center">
                  Sample Page {index + 1} of {pageCount}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Bottom Sticky CTA */}
        <div className="bg-white border-t border-[#dce9f5] px-4 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="text-[12px] text-medmuted">
            Like the quality? Get all <b className="text-navy">{note.pageCount} pages</b>{" "}
            ({note.fileFormat === "zip" ? "ZIP" : "PDF"}) instantly:
          </div>
          <button
            type="button"
            onClick={() => onBuy(note)}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#16a34a] hover:bg-[#15803d] text-white font-extrabold text-[14px] px-6 py-3 rounded-xl cursor-pointer transition-colors shadow-[0_5px_12px_rgba(22,163,74,0.28)]"
          >
            <ShoppingBag className="w-4 h-4" />
            Buy Full Notes — ₹{note.priceInr}
          </button>
        </div>
      </div>
    </div>
  );
}
