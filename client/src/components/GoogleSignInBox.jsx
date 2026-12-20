import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Copy, ExternalLink, Loader2, ShieldCheck } from "lucide-react";
import {
  clearSavedGoogleCredential,
  detectInAppBrowser,
  loadGoogleIdentityScript,
  saveGoogleCredential,
} from "../utils/googleAuth";

export default function GoogleSignInBox({
  clientId,
  session,
  onAuthenticated,
  onSignedOut,
  title = "Verify with Google Account",
  subtitle = "Sign in with Google so your notes stay locked to your real Gmail and protected against Order ID sharing.",
}) {
  const buttonContainerRef = useRef(null);
  const [scriptLoading, setScriptLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [copiedUrl, setCopiedUrl] = useState(false);

  const browserInfo = detectInAppBrowser();
  const currentUrl = typeof window !== "undefined" ? window.location.href : "";
  const androidChromeUrl =
    browserInfo.isAndroid && currentUrl
      ? `intent://${currentUrl.replace(/^https?:\/\//i, "")}#Intent;scheme=https;package=com.android.chrome;end`
      : "";

  useEffect(() => {
    if (!clientId || session) return;

    let cancelled = false;
    setScriptLoading(true);
    setLoadError("");

    loadGoogleIdentityScript().then((loaded) => {
      if (cancelled) return;
      setScriptLoading(false);

      if (!loaded || !window.google?.accounts?.id || !buttonContainerRef.current) {
        setLoadError(
          "Could not load Google Sign-In. Please check your internet or open this page in Chrome / Safari."
        );
        return;
      }

      try {
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: (resp) => {
            if (cancelled) return;
            const saved = saveGoogleCredential(resp?.credential);
            if (saved) {
              onAuthenticated?.(saved);
            } else {
              setLoadError("Google sign-in did not complete. Please try again.");
            }
          },
          auto_select: false,
          cancel_on_tap_outside: true,
        });

        buttonContainerRef.current.innerHTML = "";
        const boxWidth = Math.min(340, Math.max(240, buttonContainerRef.current.clientWidth || 300));
        window.google.accounts.id.renderButton(buttonContainerRef.current, {
          theme: "outline",
          size: "large",
          type: "standard",
          shape: "pill",
          text: "continue_with",
          width: boxWidth,
        });
      } catch {
        setLoadError("Unable to initialize Google Sign-In here. Please open this page in Chrome.");
      }
    });

    return () => {
      cancelled = true;
    };
  }, [clientId, session, onAuthenticated]);

  if (!clientId) return null;

  function handleSwitchAccount() {
    clearSavedGoogleCredential();
    if (window.google?.accounts?.id?.disableAutoSelect) {
      window.google.accounts.id.disableAutoSelect();
    }
    onSignedOut?.();
  }

  function handleCopyLink() {
    if (!currentUrl) return;
    navigator.clipboard?.writeText(currentUrl).then(() => {
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    });
  }

  if (session) {
    return (
      <div className="p-3 rounded-xl bg-[#eaf8f0] border border-[#b4e4c9] flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          {session.picture ? (
            <img
              src={session.picture}
              alt={session.name || session.email}
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-full border border-[#8ed3ae] shrink-0"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-medgreen text-white grid place-items-center shrink-0">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          )}
          <div className="min-w-0">
            <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-medgreen flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              Verified Google Account
            </div>
            <div className="text-[12.5px] font-bold text-navy truncate">{session.email}</div>
          </div>
        </div>
        <button
          type="button"
          onClick={handleSwitchAccount}
          className="text-[11px] font-bold text-medblue hover:underline bg-white border border-[#cfe3f4] px-2.5 py-1.5 rounded-lg cursor-pointer shrink-0"
        >
          Switch
        </button>
      </div>
    );
  }

  return (
    <div className="p-3.5 rounded-xl bg-[#f4f9ff] border-2 border-[#c6dff7]">
      <div className="flex items-start gap-2 mb-2.5">
        <ShieldCheck className="w-4 h-4 text-medblue shrink-0 mt-0.5" />
        <div>
          <div className="text-[12.5px] font-extrabold text-navy">{title}</div>
          <p className="text-[11px] text-[#3c5a78] leading-snug mt-0.5">{subtitle}</p>
        </div>
      </div>

      {browserInfo.isInApp && (
        <div className="mb-2.5 p-2.5 rounded-lg bg-[#fff8e1] border border-[#f5d46b] text-[#5e4200] text-[11px] leading-snug">
          <b>Opened inside {browserInfo.appName}:</b> Google Sign-In may be blocked in app browsers.
          Tap <b>⋮</b> → <b>Open in Chrome / Safari</b> if the Google button does not open.
          <div className="flex flex-wrap gap-2 mt-2">
            {androidChromeUrl && (
              <a
                href={androidChromeUrl}
                className="inline-flex items-center gap-1 bg-navy text-white font-bold px-2.5 py-1 rounded-md text-[10.5px]"
              >
                <ExternalLink className="w-3 h-3" />
                Open in Chrome
              </a>
            )}
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1 bg-white border border-[#d6c289] text-navy font-bold px-2.5 py-1 rounded-md text-[10.5px] cursor-pointer"
            >
              <Copy className="w-3 h-3" />
              {copiedUrl ? "Link Copied!" : "Copy Page Link"}
            </button>
          </div>
        </div>
      )}

      {scriptLoading && (
        <div className="flex items-center justify-center gap-2 py-2 text-[12px] text-medmuted font-semibold">
          <Loader2 className="w-4 h-4 animate-spin text-medblue" />
          Loading Google Sign-In...
        </div>
      )}

      <div ref={buttonContainerRef} className="flex justify-center min-h-[40px]" />

      {loadError && (
        <div className="mt-2 text-[11px] text-[#9e1c40] text-center font-semibold">{loadError}</div>
      )}
    </div>
  );
}
