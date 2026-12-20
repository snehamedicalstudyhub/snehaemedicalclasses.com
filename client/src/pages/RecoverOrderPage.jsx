import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Eye,
  HelpCircle,
  Loader2,
  Search,
} from "lucide-react";
import GoogleSignInBox from "../components/GoogleSignInBox";
import ProtectedNoteReader from "../components/ProtectedNoteReader";
import {
  clearSavedGoogleCredential,
  fetchGoogleAuthConfig,
  getSavedGoogleSession,
} from "../utils/googleAuth";
import {
  getSavedOrders,
  parseJsonSafe,
} from "../utils/storage";

export default function RecoverOrderPage() {
  const [mode, setMode] = useState("orderId"); // "orderId" | "forgot"
  const [orderNumber, setOrderNumber] = useState("");
  const [identifier, setIdentifier] = useState("");

  const [lookupEmail, setLookupEmail] = useState("");
  const [lookupPhone, setLookupPhone] = useState("");
  const [foundOrders, setFoundOrders] = useState([]);
  const [openingOrder, setOpeningOrder] = useState("");
  const [readerOpen, setReaderOpen] = useState(false);

  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [authConfig, setAuthConfig] = useState({
    googleAuthEnabled: false,
    googleClientId: "",
  });
  const [googleSession, setGoogleSession] = useState(() => getSavedGoogleSession());

  useEffect(() => {
    setRecentOrders(getSavedOrders());
    fetchGoogleAuthConfig().then((cfg) => setAuthConfig(cfg));
    const existing = getSavedGoogleSession();
    if (existing) {
      setGoogleSession(existing);
      setLookupEmail((prev) => prev || existing.email);
    }
  }, []);

  async function requestDownloadLink(targetOrderNumber, contactValue) {
    const activeGoogle = googleSession || getSavedGoogleSession();
    if (authConfig.googleAuthEnabled && !activeGoogle?.credential) {
      throw new Error(
        "Please sign in with your Google account above to verify you are the buyer."
      );
    }

    const res = await fetch("/api/orders/recover", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderNumber: targetOrderNumber.trim(),
        identifier: String(contactValue || activeGoogle?.email || "").trim(),
        googleCredential: activeGoogle?.credential || "",
      }),
    });
    const data = await parseJsonSafe(res);
    if (!res.ok) {
      if (res.status === 401 && authConfig.googleAuthEnabled) {
        clearSavedGoogleCredential();
        setGoogleSession(null);
      }
      throw new Error(data.error || "Unable to recover your order.");
    }
    return data;
  }

  async function handleRecover(e) {
    e.preventDefault();
    setError("");
    setResult(null);
    setLoading(true);

    try {
      const contactValue = authConfig.googleAuthEnabled
        ? googleSession?.email || ""
        : identifier;
      const data = await requestDownloadLink(orderNumber, contactValue);
      setResult(data);
      setReaderOpen(true);
    } catch (err) {
      setError(err.message || "Recovery request failed.");
    } finally {
      setLoading(false);
    }
  }

  async function handleFindByEmailPhone(e) {
    e.preventDefault();
    setError("");
    setResult(null);
    setFoundOrders([]);

    const activeGoogle = googleSession || getSavedGoogleSession();
    if (authConfig.googleAuthEnabled && !activeGoogle?.credential) {
      setError("Please sign in with your Google account above first.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/orders/find", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          buyerEmail: (activeGoogle?.email || lookupEmail).trim(),
          buyerPhone: lookupPhone.trim(),
          googleCredential: activeGoogle?.credential || "",
        }),
      });
      const data = await parseJsonSafe(res);
      if (!res.ok) {
        if (res.status === 401 && authConfig.googleAuthEnabled) {
          clearSavedGoogleCredential();
          setGoogleSession(null);
        }
        throw new Error(data.error || "No matching paid orders found.");
      }
      setFoundOrders(Array.isArray(data.orders) ? data.orders : []);
    } catch (err) {
      setError(err.message || "Order lookup failed.");
    } finally {
      setLoading(false);
    }
  }

  async function handleOpenFoundOrder(order) {
    setError("");
    setResult(null);
    setOpeningOrder(order.orderNumber);
    try {
      const contactToUse = googleSession?.email || lookupEmail || lookupPhone;
      const data = await requestDownloadLink(order.orderNumber, contactToUse);
      setResult(data);
      setFoundOrders((prev) =>
        prev.map((item) =>
          item.orderNumber === order.orderNumber
            ? {
                ...item,
                viewCount: data.viewCount,
              }
            : item
        )
      );
      if (data.viewUrl) {
        setReaderOpen(true);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setOpeningOrder("");
    }
  }

  function handleQuickFill(entry) {
    setMode("orderId");
    setOrderNumber(entry.orderNumber || "");
    setIdentifier(entry.buyerEmail || entry.buyerPhone || "");
    setError("");
    setResult(null);
  }

  return (
    <>
      <section className="hero-bg py-12">
        <div className="wrap relative z-10">
          <span className="inline-block border border-[#ffffff66] bg-[#ffffff16] rounded-full px-3.5 py-1.5 text-[10px] tracking-[1.7px] font-bold uppercase">
            GUEST ORDER RECOVERY
          </span>
          <h1 className="text-[32px] md:text-[44px] font-bold mt-3 mb-2">
            Find My Order &amp; <span className="text-medgold">View Notes Anytime</span>
          </h1>
          <p className="text-[#e2f2ff] text-[14px] max-w-[640px]">
            {authConfig.googleAuthEnabled ? (
              <>
                Sign in with your Google account and enter your Order ID (for
                example, <b>SNH-2026-A4F9C2</b>)—or switch to{" "}
                <b>Forgot Order ID?</b> to open your purchased notes in the
                protected view-only reader anytime.
              </>
            ) : (
              <>
                Enter your Order ID (for example, <b>SNH-2026-A4F9C2</b>) and
                Email or Phone—or switch to <b>Forgot Order ID?</b> to open your
                purchased notes in the protected view-only reader anytime.
              </>
            )}
          </p>
        </div>
      </section>

      <section className="py-12 bg-medpale">
        <div className="wrap max-w-[680px]">
          {recentOrders.length > 0 && (
            <div className="mb-6 bg-white border border-[#dce9f5] rounded-[13px] p-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-medblue mb-2">
                Recent Orders Saved on This Device (Click to Auto-Fill)
              </div>
              <div className="flex flex-wrap gap-2">
                {recentOrders.map((item) => (
                  <button
                    key={item.orderNumber}
                    type="button"
                    onClick={() => handleQuickFill(item)}
                    className="text-left bg-[#f4f9fe] hover:bg-[#e5f1fc] border border-[#d2e4f4] rounded-lg px-3 py-2 text-[12px] cursor-pointer transition-colors"
                  >
                    <div className="font-bold text-navy">{item.orderNumber}</div>
                    <div className="text-[11px] text-medmuted truncate max-w-[200px]">
                      {item.noteTitle}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="bg-white border border-[#e0eaf2] rounded-[15px] p-6 md:p-8 shadow-[0_7px_22px_#173d5b0b]">
            {/* Mode Switcher */}
            <div className="grid grid-cols-2 gap-2 p-1 bg-medpale rounded-xl mb-6 border border-[#dce9f5]">
              <button
                type="button"
                onClick={() => {
                  setMode("orderId");
                  setError("");
                  setResult(null);
                }}
                className={`py-2.5 px-3 rounded-lg text-[12px] sm:text-[13px] font-bold cursor-pointer transition-colors ${
                  mode === "orderId"
                    ? "bg-navy text-white shadow-sm"
                    : "text-navy hover:bg-white/70"
                }`}
              >
                Have Order ID
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("forgot");
                  setError("");
                  setResult(null);
                }}
                className={`py-2.5 px-3 rounded-lg text-[12px] sm:text-[13px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  mode === "forgot"
                    ? "bg-navy text-white shadow-sm"
                    : "text-navy hover:bg-white/70"
                }`}
              >
                <HelpCircle className="w-3.5 h-3.5" />
                Forgot Order ID?
              </button>
            </div>

            {authConfig.googleAuthEnabled && (
              <div className="mb-5">
                <GoogleSignInBox
                  clientId={authConfig.googleClientId}
                  session={googleSession}
                  onAuthenticated={(session) => {
                    setGoogleSession(session);
                    setLookupEmail(session.email);
                    setError("");
                  }}
                  onSignedOut={() => {
                    setGoogleSession(null);
                    setLookupEmail("");
                    setFoundOrders([]);
                    setResult(null);
                  }}
                  title="Step 1: Verify Your Google Account"
                  subtitle="Anti-piracy protection: sign in with the exact Google account used when buying so no one else can use your Order ID."
                />
              </div>
            )}

            {error && (
              <div className="mb-4 p-3.5 rounded-lg bg-[#fff1f4] border border-[#f8c7d4] text-[#9e1c40] text-[13px] flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {mode === "orderId" ? (
              <>
                <h2 className="text-[22px] font-bold text-navy mb-1">
                  Open Your Purchased Notes
                </h2>
                <p className="text-[13px] text-medmuted mb-5">
                  View your watermarked PDF notes online anytime using your
                  Order ID—no view limit across your phone, tablet, or laptop.
                </p>

                <form onSubmit={handleRecover} className="space-y-4">
                  <div>
                    <label className="block text-[12px] font-bold text-navy mb-1.5">
                      Order ID *
                    </label>
                    <input
                      type="text"
                      required
                      value={orderNumber}
                      onChange={(e) => setOrderNumber(e.target.value)}
                      placeholder="e.g. SNH-2026-4821"
                      className="w-full px-3.5 py-3 border border-[#d5e3ef] rounded-lg text-[14px] uppercase focus:outline-none focus:border-medblue"
                    />
                  </div>

                  {!authConfig.googleAuthEnabled && (
                    <div>
                      <label className="block text-[12px] font-bold text-navy mb-1.5">
                        Email Address or Phone Number *
                      </label>
                      <input
                        type="text"
                        required
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        placeholder="e.g. you@gmail.com or 9876543210"
                        className="w-full px-3.5 py-3 border border-[#d5e3ef] rounded-lg text-[14px] focus:outline-none focus:border-medblue"
                      />
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading || (authConfig.googleAuthEnabled && !googleSession)}
                    className="w-full bg-navy hover:bg-[#0d2846] text-white font-bold py-3.5 px-5 rounded-lg text-[14px] flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Verifying Order...
                      </>
                    ) : authConfig.googleAuthEnabled && !googleSession ? (
                      <>
                        <Search className="w-4 h-4 text-medgold" />
                        Sign in with Google Above to Verify
                      </>
                    ) : (
                      <>
                        <Search className="w-4 h-4 text-medgold" />
                        Verify &amp; Open Protected Viewer
                      </>
                    )}
                  </button>
                </form>
              </>
            ) : (
              <>
                <h2 className="text-[22px] font-bold text-navy mb-1">
                  Find Orders Without Order ID
                </h2>
                <p className="text-[13px] text-medmuted mb-5">
                  {authConfig.googleAuthEnabled ? (
                    <>
                      Sign in with your purchase Google account above and enter
                      your <b>Phone number</b> used at checkout.
                    </>
                  ) : (
                    <>
                      Enter <b>both</b> the Email address and Phone number you
                      used when paying to view your Order IDs and download
                      again.
                    </>
                  )}
                </p>

                <form onSubmit={handleFindByEmailPhone} className="space-y-4">
                  {!authConfig.googleAuthEnabled && (
                    <div>
                      <label className="block text-[12px] font-bold text-navy mb-1.5">
                        Email Address Used at Checkout *
                      </label>
                      <input
                        type="email"
                        required
                        value={lookupEmail}
                        onChange={(e) => setLookupEmail(e.target.value)}
                        placeholder="you@gmail.com"
                        className="w-full px-3.5 py-3 border border-[#d5e3ef] rounded-lg text-[14px] focus:outline-none focus:border-medblue"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-[12px] font-bold text-navy mb-1.5">
                      Phone / WhatsApp Number Used at Checkout *
                    </label>
                    <input
                      type="tel"
                      required
                      value={lookupPhone}
                      onChange={(e) => setLookupPhone(e.target.value)}
                      placeholder="e.g. 9876543210"
                      className="w-full px-3.5 py-3 border border-[#d5e3ef] rounded-lg text-[14px] focus:outline-none focus:border-medblue"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading || (authConfig.googleAuthEnabled && !googleSession)}
                    className="w-full bg-navy hover:bg-[#0d2846] text-white font-bold py-3.5 px-5 rounded-lg text-[14px] flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Searching Paid Orders...
                      </>
                    ) : authConfig.googleAuthEnabled && !googleSession ? (
                      <>
                        <Search className="w-4 h-4 text-medgold" />
                        Sign in with Google Above to Search
                      </>
                    ) : (
                      <>
                        <Search className="w-4 h-4 text-medgold" />
                        Find My Paid Orders
                      </>
                    )}
                  </button>
                </form>

                {foundOrders.length > 0 && (
                  <div className="mt-6 space-y-3">
                    <div className="text-[12px] font-bold text-navy">
                      Found {foundOrders.length} paid{" "}
                      {foundOrders.length === 1 ? "order" : "orders"}:
                    </div>
                    {foundOrders.map((order) => (
                      <div
                        key={order.orderNumber}
                        className="p-4 rounded-xl border border-[#d5e4f2] bg-[#f8fbff] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div>
                          <div className="text-[12px] font-bold text-medblue">
                            Order ID: {order.orderNumber}
                          </div>
                          <div className="font-bold text-navy text-[15px]">
                            {order.noteTitle}
                          </div>
                          <div className="text-[11px] text-medmuted mt-0.5">
                            Paid ₹{order.amountInr} · Unlimited View-Only Access
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={openingOrder === order.orderNumber}
                          onClick={() => handleOpenFoundOrder(order)}
                          className="bg-medgreen hover:bg-[#126f40] text-white font-bold text-[12px] px-4 py-2.5 rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
                        >
                          {openingOrder === order.orderNumber ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              Opening...
                            </>
                          ) : (
                            <>
                              <Eye className="w-3.5 h-3.5" />
                              View Notes
                            </>
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}

            {result && (
              <div className="mt-6 p-5 rounded-xl bg-[#f1fbf5] border border-[#bce8ce]">
                <div className="flex items-center gap-2 text-medgreen font-bold text-[14px] mb-1">
                  <CheckCircle2 className="w-5 h-5" />
                  Order Verified — {result.orderNumber}
                </div>
                <p className="text-navy font-bold text-[16px] mb-2">
                  {result.noteTitle}
                </p>
                <div className="flex flex-wrap items-center gap-3 text-[12px] text-medmuted mb-4">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-medblue" />
                    Session valid for 15 minutes (re-open anytime)
                  </span>
                  <span>
                    Unlimited View-Only Access · Opened {result.viewCount || 1}{" "}
                    {(result.viewCount || 1) === 1 ? "time" : "times"}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setReaderOpen(true)}
                  disabled={!result.viewUrl}
                  className="w-full bg-medgreen hover:bg-[#126f40] text-white font-bold py-3.5 px-4 rounded-lg text-[14px] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Eye className="w-4 h-4" />
                  Open &amp; View Notes Now
                </button>
              </div>
            )}

            <div className="mt-6 pt-4 border-t border-[#e7f0f8] flex flex-wrap justify-between items-center gap-3 text-[12px] text-medmuted">
              <span>Need help with an order?</span>
              <Link to="/contact" className="text-medblue font-bold hover:underline">
                Contact Support →
              </Link>
            </div>
          </div>
        </div>
      </section>
      <ProtectedNoteReader
        open={Boolean(readerOpen && result?.viewUrl)}
        title={result?.noteTitle}
        viewUrl={result?.viewUrl}
        fileFormat={result?.fileFormat || "pdf"}
        watermark={result?.watermark || { orderNumber: result?.orderNumber }}
        onClose={() => setReaderOpen(false)}
      />
    </>
  );
}
