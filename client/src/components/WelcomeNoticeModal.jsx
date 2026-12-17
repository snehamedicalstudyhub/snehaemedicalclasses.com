import { useEffect, useState } from "react";
import { CheckCircle2, ExternalLink, Play, Sparkles, X } from "lucide-react";
import { TUTORIAL_YOUTUBE_URL } from "../utils/socialLinks";

const NOTICE_DISMISSED_KEY = "sneha_tutorial_notice_dismissed_v1";

function isDismissedInSession() {
  try {
    return sessionStorage.getItem(NOTICE_DISMISSED_KEY) === "1";
  } catch {
    return false;
  }
}

export default function WelcomeNoticeModal({ suppress = false }) {
  const [open, setOpen] = useState(() => !isDismissedInSession());

  function handleDismiss() {
    try {
      sessionStorage.setItem(NOTICE_DISMISSED_KEY, "1");
    } catch {
      // Ignore private browsing storage restrictions
    }
    setOpen(false);
  }

  useEffect(() => {
    if (!open || suppress) return undefined;
    function onKeyDown(e) {
      if (e.key === "Escape") handleDismiss();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, suppress]);

  if (!open || suppress) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#071c33]/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleDismiss();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-notice-title"
        className="bg-white rounded-2xl max-w-[540px] w-full shadow-[0_24px_65px_#04152877] border-2 border-[#c6dff5] overflow-hidden relative animate-[fadeIn_0.2s_ease-out]"
      >
        {/* Prominent Top Header with Big Visible Cross Button */}
        <div className="bg-gradient-to-r from-[#092f61] via-[#0e5a8a] to-[#d92638] text-white px-5 sm:px-6 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-white/15 border border-white/25 grid place-items-center shrink-0">
              <Play className="w-4 h-4 fill-white text-white" />
            </span>
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1 text-[10px] tracking-[1.8px] uppercase font-extrabold text-[#ffd75e]">
                <Sparkles className="w-3 h-3" />
                IMPORTANT NOTICE · WEBSITE GUIDE
              </span>
              <div className="text-[14px] sm:text-[15px] font-bold truncate">
                Sneha e-Medical Classes – Nursing Notes Hub
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Close notice popup"
            title="Close popup"
            className="w-9 h-9 rounded-full bg-white text-navy hover:bg-[#ffe5ea] hover:text-[#b91c1c] flex items-center justify-center shadow-md cursor-pointer transition-colors shrink-0 border-2 border-white"
          >
            <X className="w-5 h-5 stroke-[2.75]" />
          </button>
        </div>

        {/* Notice Body */}
        <div className="p-5 sm:p-7">
          <div className="inline-block bg-[#fff1f2] text-[#d92638] border border-[#fecdd3] text-[11px] font-extrabold uppercase tracking-wider px-3 py-1 rounded-full mb-3">
            New Website Tutorial
          </div>

          <h2
            id="welcome-notice-title"
            className="text-[22px] sm:text-[26px] font-extrabold text-navy leading-tight mb-2.5"
          >
            New to Our Website? Watch the Full Tutorial Video!
          </h2>

          <p className="text-[13.5px] sm:text-[14.5px] text-[#32516e] leading-relaxed mb-4">
            If you are visiting for the first time or facing <b>any problem</b>{" "}
            searching notes, viewing free samples, paying via UPI, or
            downloading your PDFs, watch our complete step-by-step tutorial
            video linked on YouTube.
          </p>

          <div className="bg-[#f4f9fe] border border-[#d6e7f7] rounded-xl p-3.5 mb-5 space-y-2 text-[12.5px] font-bold text-navy">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#16a34a] shrink-0" />
              <span>How to find ANM, GNM, B.Sc., M.Sc., Ph.D. &amp; NORCET notes</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#16a34a] shrink-0" />
              <span>How to preview free 2-page samples before buying</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#16a34a] shrink-0" />
              <span>How to pay safely via UPI &amp; download instantly</span>
            </div>
          </div>

          <div className="space-y-2.5">
            <a
              href={TUTORIAL_YOUTUBE_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleDismiss}
              className="w-full bg-[#f12c40] hover:bg-[#d61e31] text-white font-extrabold text-[14.5px] py-3.5 px-5 rounded-xl shadow-[0_6px_16px_rgba(241,44,64,0.3)] flex items-center justify-center gap-2.5 transition-all"
            >
              <Play className="w-4 h-4 fill-white" />
              Watch Full Tutorial on YouTube
              <ExternalLink className="w-4 h-4" />
            </a>

            <button
              type="button"
              onClick={handleDismiss}
              className="w-full border border-[#cfe1f0] bg-[#f7fbff] hover:bg-[#eaf4fb] text-navy font-bold text-[13px] py-2.5 px-4 rounded-xl cursor-pointer transition-colors"
            >
              Close &amp; Continue to Website →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
