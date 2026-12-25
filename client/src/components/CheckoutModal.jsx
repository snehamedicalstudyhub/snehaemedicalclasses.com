import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  Lock,
  Loader2,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  clearPendingOrder,
  parseJsonSafe,
  saveOrderToLocal,
  savePendingOrder,
} from "../utils/storage";
import {
  clearSavedGoogleCredential,
  fetchGoogleAuthConfig,
  getSavedGoogleSession,
} from "../utils/googleAuth";
import { getNoteTypeMeta } from "../utils/noteTypes";
import GoogleSignInBox from "./GoogleSignInBox";
import NoteMetaBadges from "./NoteMetaBadges";
import ProtectedNoteReader from "./ProtectedNoteReader";

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function CheckoutModal({
  note,
  initialPaidResult = null,
  onClose,
}) {
  const [buyerName, setBuyerName] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [error, setError] = useState("");
  const [paidResult, setPaidResult] = useState(initialPaidResult);
  const [pendingOrderInfo, setPendingOrderInfo] = useState(null);
  const [copied, setCopied] = useState(false);
  const [readerOpen, setReaderOpen] = useState(false);
  const [authConfig, setAuthConfig] = useState({
    googleAuthEnabled: false,
    googleClientId: "",
  });
  const [googleSession, setGoogleSession] = useState(() => getSavedGoogleSession());

  const mountedRef = useRef(true);
  const resolvedRef = useRef(Boolean(initialPaidResult));
  const pendingRef = useRef(null);

  useEffect(() => {
    mountedRef.current = true;
    fetchGoogleAuthConfig().then((cfg) => {
      if (mountedRef.current) {
        setAuthConfig(cfg);
      }
    });
    const existingSession = getSavedGoogleSession();
    if (existingSession) {
      setGoogleSession(existingSession);
      setBuyerEmail((prev) => prev || existingSession.email);
      setBuyerName((prev) => prev || existingSession.name);
    }
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (initialPaidResult) {
      resolvedRef.current = true;
      setPaidResult(initialPaidResult);
    } else {
      resolvedRef.current = false;
      setPaidResult(null);
      pendingRef.current = null;
      setPendingOrderInfo(null);
      setError("");
      setStatusMessage("");
      setLoading(false);
      setReaderOpen(false);
    }
  }, [note?._id, initialPaidResult]);

  if (!note) return null;

  const typeMeta = getNoteTypeMeta(note.noteType);

  function finalizeSuccess(data) {
    if (resolvedRef.current || !mountedRef.current) return;
    resolvedRef.current = true;
    clearPendingOrder();
    pendingRef.current = null;
    setPendingOrderInfo(null);

    saveOrderToLocal({
      orderNumber: data.orderNumber,
      noteTitle: data.noteTitle || note.title,
      buyerEmail:
        data.buyerEmail || buyerEmail.trim().toLowerCase(),
      buyerPhone: data.buyerPhone || buyerPhone.trim(),
      amountInr: note.priceInr,
      createdAt: new Date().toISOString(),
    });

    setPaidResult(data);
    setError("");
    setStatusMessage("");
    setLoading(false);
  }

  async function tryClaimOrder(info, attempts = 3) {
    if (!info?.orderNumber || !info?.razorpayOrderId) return false;

    for (let i = 0; i < attempts; i += 1) {
      if (!mountedRef.current || resolvedRef.current) return true;
      try {
        const activeGoogle = googleSession || getSavedGoogleSession();
        const res = await fetch("/api/orders/claim", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderNumber: info.orderNumber,
            razorpayOrderId: info.razorpayOrderId,
            googleCredential: activeGoogle?.credential || "",
          }),
        });
        const data = await parseJsonSafe(res);
        if (res.ok && data.success && data.status === "PAID") {
          finalizeSuccess(data);
          return true;
        }
      } catch {
        // Retry if transient network hiccup right after UPI app switch
      }
      if (i < attempts - 1) {
        await new Promise((r) => setTimeout(r, 2000));
      }
    }
    return false;
  }

  function handleCopyOrderId() {
    if (!paidResult?.orderNumber) return;
    navigator.clipboard?.writeText(paidResult.orderNumber).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  async function handleCheckoutSubmit(e) {
    e.preventDefault();
    setError("");

    const activeGoogle = googleSession || getSavedGoogleSession();
    if (authConfig.googleAuthEnabled && !activeGoogle?.credential) {
      setError("Please sign in with Google first so we can lock your notes to your verified Gmail.");
      return;
    }

    setLoading(true);
    setStatusMessage("Creating your order...");

    try {
      const effectiveEmail = activeGoogle?.email || buyerEmail;
      const createRes = await fetch("/api/orders/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          noteId: note._id,
          buyerName,
          buyerEmail: effectiveEmail,
          buyerPhone,
          googleCredential: activeGoogle?.credential || "",
        }),
      });

      const createData = await parseJsonSafe(createRes);
      if (!createRes.ok) {
        if (createRes.status === 401 && authConfig.googleAuthEnabled) {
          clearSavedGoogleCredential();
          setGoogleSession(null);
        }
        throw new Error(createData.error || "Unable to initiate order.");
      }

      const pendingMeta = {
        orderNumber: createData.orderNumber,
        razorpayOrderId: createData.razorpayOrderId,
        noteId: note._id,
        noteTitle: note.title,
        noteType: note.noteType || "subject",
        fileFormat: note.fileFormat || "pdf",
        buyerEmail: effectiveEmail.trim().toLowerCase(),
        buyerPhone: buyerPhone.trim(),
        amountInr: note.priceInr,
      };
      pendingRef.current = pendingMeta;
      setPendingOrderInfo(pendingMeta);
      savePendingOrder(pendingMeta);

      setStatusMessage("Loading Razorpay secure checkout...");
      const sdkLoaded = await loadRazorpayScript();
      if (!sdkLoaded || !window.Razorpay) {
        throw new Error(
          "Could not load Razorpay Checkout. Please check your internet connection and try again."
        );
      }

      const options = {
        key: createData.keyId,
        amount: createData.amount,
        currency: createData.currency || "INR",
        name: "Sneha e-Medical Classes",
        description: note.title,
        image: "/assets/sneha-youtube-logo.jpg",
        order_id: createData.razorpayOrderId,
        prefill: {
          name: buyerName.trim(),
          email: (activeGoogle?.email || buyerEmail).trim(),
          contact: buyerPhone.trim(),
        },
        notes: {
          orderNumber: createData.orderNumber,
        },
        theme: {
          color: typeMeta.hexColor || "#12365b",
        },
        modal: {
          ondismiss: async () => {
            // Wait briefly so Razorpay's handler fires first if payment succeeded cleanly
            await new Promise((r) => setTimeout(r, 700));
            if (!mountedRef.current || resolvedRef.current) return;

            if (pendingRef.current) {
              setLoading(true);
              setStatusMessage("Checking payment status with Razorpay...");
              const claimed = await tryClaimOrder(pendingRef.current, 3);
              if (claimed || !mountedRef.current) return;
            }

            setLoading(false);
            setStatusMessage("");
          },
        },
        handler: async (response) => {
          if (resolvedRef.current) return;
          try {
            setLoading(true);
            setStatusMessage("Verifying payment & unlocking file...");

            const activeGoogle = googleSession || getSavedGoogleSession();
            const verifyRes = await fetch("/api/orders/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                googleCredential: activeGoogle?.credential || "",
              }),
            });

            const verifyData = await parseJsonSafe(verifyRes);
            if (!verifyRes.ok) {
              const recovered = await tryClaimOrder(pendingRef.current, 2);
              if (recovered) return;
              throw new Error(
                verifyData.error ||
                  `Payment captured! Use Order ID ${createData.orderNumber} on the Find My Order page.`
              );
            }

            finalizeSuccess(verifyData);
          } catch (verifyErr) {
            if (!mountedRef.current || resolvedRef.current) return;
            setError(verifyErr.message);
            setLoading(false);
            setStatusMessage("");
          }
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", (resp) => {
        setError(
          resp?.error?.description ||
            "Payment was declined or cancelled. Please try again."
        );
        setLoading(false);
        setStatusMessage("");
      });
      rzp.open();
    } catch (err) {
      setError(err.message || "Something went wrong starting checkout.");
      setLoading(false);
      setStatusMessage("");
    }
  }

  return (
    <div
      className="fixed inset-0 bg-[#001a35bb] z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkout-modal-title"
        className={`bg-white rounded-t-[20px] sm:rounded-[15px] p-4 sm:p-6 w-full max-w-[445px] relative shadow-2xl border-2 ${typeMeta.cardBorder} max-h-[90dvh] overflow-y-auto`}
      >
        <div
          className={`${typeMeta.accentBar} text-white -mx-4 sm:-mx-6 -mt-4 sm:-mt-6 mb-3 px-4 sm:px-6 py-2.5 flex items-center justify-between gap-2 rounded-t-[18px] sm:rounded-t-[13px]`}
        >
          <div className="min-w-0">
            <span className="block text-[9.5px] tracking-[1.6px] uppercase opacity-90 font-bold">
              INSTANT {note.fileFormat === "zip" ? "ZIP BUNDLE" : "PDF"} CHECKOUT
            </span>
            <div className="text-[15px] sm:text-[17px] font-extrabold tracking-wide uppercase truncate">
              {typeMeta.defaultIcon} {typeMeta.label}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label="Close checkout dialog"
            className="border-0 bg-white/20 hover:bg-white/30 rounded-full w-8 h-8 flex items-center justify-center text-white cursor-pointer disabled:opacity-50 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!paidResult ? (
          <>
            <h2
              id="checkout-modal-title"
              className="text-[18px] sm:text-[20px] font-bold text-navy mb-1.5"
            >
              {note.title}
            </h2>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-medmuted mb-2.5 pb-2.5 border-b border-[#e5eff8]">
              <span
                className={`font-bold px-2.5 py-0.5 rounded-full border ${typeMeta.badgeBg} ${typeMeta.badgeText} ${typeMeta.badgeBorder}`}
              >
                {typeMeta.shortLabel}
              </span>
              <span className="bg-[#f4f8fc] text-navy font-bold px-2 py-0.5 rounded-full">
                {note.pageCount}p · {note.fileFormat === "zip" ? "ZIP" : "PDF"}
              </span>
              <span className="ml-auto text-[19px] font-extrabold text-medgreen">
                ₹{note.priceInr}
              </span>
            </div>

            <NoteMetaBadges note={note} className="mb-2.5" />

            {note.description && (
              <div className="mb-3 p-2.5 rounded-lg bg-[#f8fbff] border border-[#dce9f5] text-[11.5px] leading-snug text-[#355370] whitespace-pre-line break-words max-h-[84px] overflow-y-auto overscroll-contain">
                {note.description}
              </div>
            )}

            {error && (
              <div className="mb-3 p-2.5 rounded-lg bg-[#fff1f4] border border-[#f8c7d4] text-[#9e1c40] text-[11.5px] leading-relaxed">
                {error}
              </div>
            )}

            <form onSubmit={handleCheckoutSubmit} className="space-y-2.5">
              {authConfig.googleAuthEnabled && (
                <GoogleSignInBox
                  clientId={authConfig.googleClientId}
                  session={googleSession}
                  onAuthenticated={(session) => {
                    setGoogleSession(session);
                    setBuyerEmail(session.email);
                    if (!buyerName.trim() && session.name) {
                      setBuyerName(session.name);
                    }
                    setError("");
                  }}
                  onSignedOut={() => {
                    setGoogleSession(null);
                    setBuyerEmail("");
                  }}
                  title="Step 1: Verify Your Gmail with Google"
                  subtitle="Your notes & Order ID stay locked to this Google account to prevent unauthorized sharing."
                />
              )}

              <div>
                <label className="block text-[11.5px] font-bold text-navy mb-1">
                  Student Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  placeholder="e.g. Priya Sharma"
                  className="w-full px-3 py-2 border border-[#d5e3ef] rounded-lg text-[14px] focus:outline-none focus:border-medblue"
                />
              </div>

              {!authConfig.googleAuthEnabled && (
                <div>
                  <label className="block text-[11.5px] font-bold text-navy mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={buyerEmail}
                    onChange={(e) => setBuyerEmail(e.target.value)}
                    placeholder="you@gmail.com"
                    className="w-full px-3 py-2 border border-[#d5e3ef] rounded-lg text-[14px] focus:outline-none focus:border-medblue"
                  />
                </div>
              )}

              <div>
                <label className="block text-[11.5px] font-bold text-navy mb-1">
                  WhatsApp / Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  value={buyerPhone}
                  onChange={(e) => setBuyerPhone(e.target.value)}
                  placeholder="e.g. 9876543210"
                  className="w-full px-3 py-2 border border-[#d5e3ef] rounded-lg text-[14px] focus:outline-none focus:border-medblue"
                />
              </div>

              <div className="p-2.5 rounded-xl bg-[#fff8e1] border border-[#f5d46b] text-[#5e4200] text-[11px] leading-snug flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-[#b45309] shrink-0 mt-0.5" />
                <span>
                  <b>Important:</b> Do <b>not</b> close or refresh during
                  payment. After payment, copy your <b>Order ID</b>—your{" "}
                  <b>view-only notes reader</b> unlocks immediately.
                </span>
              </div>

              <button
                type="submit"
                disabled={loading || (authConfig.googleAuthEnabled && !googleSession)}
                className={`w-full font-bold py-3 px-4 rounded-lg text-[13.5px] flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${typeMeta.buttonClass}`}
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {statusMessage || "Processing..."}
                  </>
                ) : authConfig.googleAuthEnabled && !googleSession ? (
                  <>
                    <Lock className="w-4 h-4" />
                    Sign in with Google Above to Pay ₹{note.priceInr}
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4" />
                    Pay ₹{note.priceInr} via UPI / Card →
                  </>
                )}
              </button>
            </form>

            {pendingOrderInfo && !loading && (
              <div className="mt-2.5 p-2.5 rounded-lg bg-[#eef7ff] border border-[#c7e0f7] flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
                <span className="text-navy font-bold">
                  Already completed UPI payment?
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    setError("");
                    setLoading(true);
                    setStatusMessage("Confirming payment with Razorpay...");
                    const ok = await tryClaimOrder(pendingOrderInfo, 2);
                    if (!ok && mountedRef.current) {
                      setLoading(false);
                      setStatusMessage("");
                      setError(
                        `Payment for ${pendingOrderInfo.orderNumber} is not marked captured yet. If money was deducted, wait 10 seconds and tap Check Status again, or use Find My Order.`
                      );
                    }
                  }}
                  className="bg-navy text-white font-bold px-3 py-1.5 rounded-md cursor-pointer text-[11px]"
                >
                  Check Status &amp; View Notes →
                </button>
              </div>
            )}

            <div className="mt-4 flex items-center gap-2 text-[11px] text-medmuted bg-medpale p-2.5 rounded-lg">
              <ShieldCheck className="w-4 h-4 text-medblue shrink-0" />
              <span>
                {authConfig.googleAuthEnabled ? (
                  <>
                    Anti-piracy locked to your <b>Google account</b>. Re-open
                    anytime on Find My Order using your Order ID + Google.
                  </>
                ) : (
                  <>
                    No account needed. Your notes unlock immediately for{" "}
                    <b>unlimited view-only reading</b> using your Order ID.
                  </>
                )}
              </span>
            </div>
          </>
        ) : (
          <div className="text-center py-2">
            <div className="w-14 h-14 rounded-full bg-[#e5f7ee] text-medgreen mx-auto flex items-center justify-center mb-3">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <span className="text-[10px] tracking-[2px] text-medgreen font-bold uppercase">
              PAYMENT SUCCESSFUL
            </span>
            <h2 className="text-[22px] font-bold text-navy mt-1 mb-1">
              Your Nursing Notes Are Ready!
            </h2>
            <p className="text-[13px] text-medmuted mb-4">
              {paidResult.noteTitle || note.title}
            </p>

            <div className="bg-medpale border border-[#d5e4f2] rounded-xl p-3.5 mb-4 text-left">
              <div className="text-[11px] text-medmuted">
                Save your Order ID (also saved to this browser):
              </div>
              <div className="flex items-center justify-between gap-2 mt-1">
                <div className="text-[18px] font-bold text-navy tracking-wide">
                  {paidResult.orderNumber}
                </div>
                <button
                  type="button"
                  onClick={handleCopyOrderId}
                  className="inline-flex items-center gap-1 bg-white hover:bg-[#eaf4fb] border border-[#cfe1f0] text-navy text-[11px] font-bold px-2.5 py-1.5 rounded-lg cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-medgreen" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-medblue" />
                      Copy
                    </>
                  )}
                </button>
              </div>
              <div className="text-[11px] text-medmuted mt-1.5">
                Unlimited View-Only Access anytime via Order ID (
                {paidResult.viewCount || 1} view
                {(paidResult.viewCount || 1) === 1 ? "" : "s"} opened)
              </div>
              {(paidResult.invoiceSent || buyerEmail) && paidResult.invoiceSent && (
                <div className="text-[11px] text-medgreen font-bold mt-1">
                  ✓ Invoice &amp; Order ID emailed to{" "}
                  {paidResult.buyerEmail || buyerEmail}
                </div>
              )}
            </div>

            <div className="bg-[#eaf8f0] border border-[#b6e5cb] rounded-xl px-3.5 py-2.5 mb-3 text-[#135c35] text-[12.5px] font-bold">
              ✓ Payment verified! Your notes are unlocked for view-only reading.
              <span className="block text-[11px] font-normal text-[#2b6f4a] mt-0.5">
                Tap below to open the protected reader with your Order ID anytime.
              </span>
            </div>

            <button
              type="button"
              onClick={() => setReaderOpen(true)}
              disabled={!paidResult.viewUrl}
              className="w-full bg-[#16a34a] hover:bg-[#15803d] text-white font-extrabold text-[14.5px] py-3.5 px-5 rounded-xl shadow-[0_6px_14px_rgba(22,163,74,0.28)] inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Eye className="w-4 h-4" />
              Open &amp; View Notes Now →
            </button>

            <div className="mt-4 text-[12px] text-medmuted">
              Want to read later on your phone or laptop?{" "}
              <Link
                to="/recover"
                onClick={onClose}
                className="text-medblue font-bold underline"
              >
                Open with Order ID on Find My Order
              </Link>
            </div>
          </div>
        )}
      </div>

      <ProtectedNoteReader
        open={Boolean(readerOpen && paidResult?.viewUrl)}
        title={paidResult?.noteTitle || note.title}
        viewUrl={paidResult?.viewUrl}
        fileFormat={paidResult?.fileFormat || note.fileFormat || "pdf"}
        watermark={
          paidResult?.watermark || {
            orderNumber: paidResult?.orderNumber,
            buyerName: buyerName.trim() || "Verified Student",
            buyerEmail: buyerEmail.trim(),
            buyerPhone: buyerPhone.trim(),
          }
        }
        onClose={() => setReaderOpen(false)}
      />
    </div>
  );
}
