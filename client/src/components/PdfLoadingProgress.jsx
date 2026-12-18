import { Loader2 } from "lucide-react";

export function formatBytesCompact(bytes) {
  const num = Number(bytes || 0);
  if (!Number.isFinite(num) || num <= 0) return "";
  if (num < 1024) return `${num} B`;
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(0)} KB`;
  return `${(num / (1024 * 1024)).toFixed(1)} MB`;
}

export default function PdfLoadingProgress({
  progress = 1,
  statusText = "Downloading PDF notes...",
  loadedBytes = 0,
  totalBytes = 0,
  accentClass = "bg-medblue",
}) {
  const safePercent = Math.max(1, Math.min(100, Math.round(Number(progress) || 1)));
  const loadedLabel = formatBytesCompact(loadedBytes);
  const totalLabel = formatBytesCompact(totalBytes);

  return (
    <div className="w-full max-w-[340px] mx-auto bg-white border border-[#cfe1f0] rounded-2xl p-5 shadow-sm text-center">
      <div className="flex items-center justify-center gap-2 text-navy font-extrabold text-[14px] mb-3">
        <Loader2 className="w-5 h-5 animate-spin text-medblue shrink-0" />
        <span>{statusText}</span>
      </div>

      <div className="flex items-center justify-between text-[12px] font-bold mb-1.5">
        <span className="text-medmuted">
          {totalLabel && loadedLabel
            ? `${loadedLabel} / ${totalLabel}`
            : loadedLabel
              ? `${loadedLabel} loaded`
              : "Please wait..."}
        </span>
        <span className="text-navy text-[15px] font-extrabold tabular-nums">
          {safePercent}%
        </span>
      </div>

      <div
        className="w-full h-3 bg-[#e5eff8] rounded-full overflow-hidden border border-[#d2e3f3]"
        role="progressbar"
        aria-valuemin={1}
        aria-valuemax={100}
        aria-valuenow={safePercent}
      >
        <div
          className={`h-full ${accentClass} rounded-full transition-all duration-200 ease-out`}
          style={{ width: `${safePercent}%` }}
        />
      </div>

      <p className="text-[11px] text-medmuted mt-2.5">
        Large PDF files stay open on screen while downloading.
      </p>
    </div>
  );
}
