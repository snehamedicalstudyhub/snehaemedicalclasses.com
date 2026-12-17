import { useEffect, useState } from "react";
import { ExternalLink, Play, X } from "lucide-react";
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
      className="fixed inset-0 z-50 bg-[#071c33]/45 backdrop-blur-[2px] flex items-center justify-center p-5 sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleDismiss();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-notice-title"
        className="bg-white rounded-2xl max-w-[360px] w-full shadow-[0_20px_50px_#04152855] border-2 border-[#b7daf7] overflow-hidden relative"
      >
        {/* Compact Notice Bar with Big Cross Button */}
        <div className="bg-gradient-to-r from-[#092f61] to-[#d92638] text-white px-4 py-2.5 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] tracking-[1.4px] uppercase font-extrabold text-[#ffd75e]">
            <Play className="w-3.5 h-3.5 fill-[#ffd75e] text-[#ffd75e]" />
            QUICK WEBSITE NOTICE
          </span>

          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Close notice popup"
            title="Close popup"
            className="w-7 h-7 rounded-full bg-white text-navy hover:bg-[#ffe5ea] hover:text-[#b91c1c] flex items-center justify-center shadow-sm cursor-pointer transition-colors shrink-0"
          >
            <X className="w-4 h-4 stroke-[2.75]" />
          </button>
        </div>

        {/* Compact Message */}
        <div className="p-4 sm:p-5 text-center">
          <h2
            id="welcome-notice-title"
            className="text-[17px] sm:text-[18px] font-extrabold text-navy leading-snug mb-1.5"
          >
            New to Our Website? Watch Tutorial!
          </h2>

          <p className="text-[12.5px] text-[#32516e] leading-relaxed mb-4">
            Facing any problem searching, previewing, or downloading notes?
            Watch the full website tutorial on YouTube.
          </p>

          <a
            href={TUTORIAL_YOUTUBE_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleDismiss}
            className="w-full bg-[#f12c40] hover:bg-[#d61e31] text-white font-bold text-[13px] py-2.5 px-4 rounded-xl shadow-[0_4px_12px_rgba(241,44,64,0.28)] flex items-center justify-center gap-2 transition-colors mb-2"
          >
            <Play className="w-3.5 h-3.5 fill-white" />
            Watch Tutorial on YouTube
            <ExternalLink className="w-3.5 h-3.5" />
          </a>

          <button
            type="button"
            onClick={handleDismiss}
            className="w-full text-[12px] font-bold text-medmuted hover:text-navy py-1.5 cursor-pointer transition-colors"
          >
            Close Notice (✕)
          </button>
        </div>
      </div>
    </div>
  );
}
