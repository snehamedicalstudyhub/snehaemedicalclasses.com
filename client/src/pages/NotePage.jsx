import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ChevronRight,
  Eye,
  FileArchive,
  FileText,
  Loader2,
  ShieldCheck,
  ShoppingBag,
} from "lucide-react";
import CheckoutModal from "../components/CheckoutModal";
import NoteMetaBadges from "../components/NoteMetaBadges";
import SamplePreviewModal from "../components/SamplePreviewModal";
import { getNoteTypeMeta } from "../utils/noteTypes";
import { findAnyCourseDefinition } from "../utils/nursingCurriculum";
import { isSafeHttpUrl, parseJsonSafe } from "../utils/storage";

export default function NotePage() {
  const { slug: paramSlug } = useParams();
  const [searchParams] = useSearchParams();
  const slug = (paramSlug || searchParams.get("slug") || "").trim().toLowerCase();

  const [note, setNote] = useState(null);
  const [relatedNotes, setRelatedNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [checkoutNote, setCheckoutNote] = useState(null);
  const [sampleNote, setSampleNote] = useState(null);

  useEffect(() => {
    if (!slug) {
      setLoading(false);
      setError("No note was specified.");
      return undefined;
    }

    const controller = new AbortController();
    setLoading(true);
    setError("");

    fetch(`/api/notes/${encodeURIComponent(slug)}`, { signal: controller.signal })
      .then(async (res) => ({ ok: res.ok, data: await parseJsonSafe(res) }))
      .then(({ ok, data }) => {
        if (!ok || !data.note) {
          throw new Error(data.error || "Nursing note not found.");
        }
        setNote(data.note);
        setRelatedNotes(Array.isArray(data.relatedNotes) ? data.relatedNotes : []);
      })
      .catch((err) => {
        if (err.name === "AbortError") return;
        setNote(null);
        setError(err.message || "Unable to load note.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [slug]);

  // Update page title, meta description, canonical URL, and Product JSON-LD for Google Search
  useEffect(() => {
    if (!note) return undefined;

    const prevTitle = document.title;
    const descEl = document.querySelector('meta[name="description"]');
    const prevDesc = descEl?.getAttribute("content") || "";
    const canonicalEl = document.querySelector('link[rel="canonical"]');
    const prevCanonical = canonicalEl?.getAttribute("href") || "";

    const coursePart = note.courseName ? `${note.courseName} ` : "";
    const subjectPart = note.subject ? `${note.subject} ` : "";
    const topicPart =
      note.topicName &&
      !String(note.title || "").toLowerCase().includes(String(note.topicName).toLowerCase())
        ? ` (${note.topicName})`
        : "";
    const unitPart =
      note.unitName &&
      !String(note.title || "").toLowerCase().includes(String(note.unitName).toLowerCase())
        ? ` · ${note.unitName}`
        : "";
    const pageTitle = `${note.title}${topicPart}${unitPart} – ${coursePart}PDF Notes Download | Sneha e-Medical Classes`;
    const pageDesc = `${coursePart}${subjectPart}${note.unitName ? `${note.unitName} ` : ""}${note.topicName ? `${note.topicName} ` : ""}exam-oriented nursing PDF notes (${note.pageCount} pages, ₹${note.priceInr}). ${String(
      note.description || ""
    ).slice(0, 140)} Preview free sample & read instantly via UPI.`;
    const canonicalUrl = `${window.location.origin}/note/${encodeURIComponent(
      note.slug
    )}`;

    document.title = pageTitle;
    if (descEl) descEl.setAttribute("content", pageDesc);
    if (canonicalEl) canonicalEl.setAttribute("href", canonicalUrl);

    const ldJson = document.createElement("script");
    ldJson.type = "application/ld+json";
    ldJson.id = "note-product-jsonld";
    ldJson.text = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "Product",
      name: note.title,
      description: note.description || pageDesc,
      category: `${note.courseName || "Nursing"} / ${note.subject || "Medical Notes"}`,
      brand: {
        "@type": "Organization",
        name: "Sneha e-Medical Classes",
      },
      offers: {
        "@type": "Offer",
        priceCurrency: "INR",
        price: String(note.priceInr),
        availability: "https://schema.org/InStock",
        url: canonicalUrl,
      },
    });
    document.head.appendChild(ldJson);

    return () => {
      document.title = prevTitle;
      if (descEl && prevDesc) descEl.setAttribute("content", prevDesc);
      if (canonicalEl && prevCanonical) canonicalEl.setAttribute("href", prevCanonical);
      document.getElementById("note-product-jsonld")?.remove();
    };
  }, [note]);

  const typeMeta = getNoteTypeMeta(note?.noteType);
  const courseDef = findAnyCourseDefinition(note?.courseName);
  const courseLink = courseDef ? `/courses/${courseDef.id}` : "/#notes";
  const hasSafeSample = isSafeHttpUrl(note?.samplePdfUrl);

  return (
    <section className="py-10 md:py-14 bg-medpale min-h-[70vh]">
      <div className="wrap max-w-[920px]">
        <div className="flex flex-wrap items-center gap-1.5 text-[12px] font-bold text-medmuted mb-5">
          <Link to="/" className="text-medblue hover:underline">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <Link to={courseLink} className="text-medblue hover:underline">
            {note?.courseName || "Nursing Notes Store"}
          </Link>
          {note && (
            <>
              <ChevronRight className="w-3.5 h-3.5" />
              <span className="text-navy truncate max-w-[260px] sm:max-w-none">
                {note.title}
              </span>
            </>
          )}
        </div>

        {loading ? (
          <div className="bg-white border border-[#dce9f5] rounded-2xl p-12 text-center shadow-sm">
            <Loader2 className="w-7 h-7 animate-spin text-medblue mx-auto mb-2.5" />
            <p className="text-navy font-bold text-[14px]">Loading note details...</p>
          </div>
        ) : error || !note ? (
          <div className="bg-white border border-[#f8c7d4] rounded-2xl p-10 text-center shadow-sm">
            <h1 className="text-[22px] font-bold text-navy mb-2">
              Note Not Found
            </h1>
            <p className="text-medmuted text-[14px] mb-5">
              {error || "This nursing PDF note may have been updated or moved."}
            </p>
            <Link
              to="/#notes"
              className="inline-flex items-center gap-2 bg-navy text-white font-bold text-[13px] px-5 py-3 rounded-lg"
            >
              <ArrowLeft className="w-4 h-4" />
              Browse All Nursing Notes
            </Link>
          </div>
        ) : (
          <div className="space-y-8">
            <article
              className={`bg-white border-2 ${typeMeta.cardBorder} rounded-2xl overflow-hidden shadow-[0_10px_30px_#12365b12]`}
            >
              <div
                className={`${typeMeta.accentBar} text-white px-5 sm:px-7 py-4 flex flex-wrap items-center justify-between gap-2`}
              >
                <div>
                  <span className="text-[10px] tracking-[1.8px] uppercase font-bold opacity-90 block">
                    SNEHA E-MEDICAL CLASSES · DIGITAL {note.fileFormat === "zip" ? "ZIP BUNDLE" : "PDF NOTES"}
                  </span>
                  <div className="text-[17px] sm:text-[19px] font-extrabold uppercase tracking-wide mt-0.5">
                    {typeMeta.defaultIcon} {typeMeta.label}
                  </div>
                </div>
                <span className="bg-white/20 text-white px-3 py-1 rounded-full text-[11.5px] font-bold inline-flex items-center gap-1.5">
                  {note.fileFormat === "zip" ? (
                    <FileArchive className="w-3.5 h-3.5" />
                  ) : (
                    <FileText className="w-3.5 h-3.5" />
                  )}
                  {note.pageCount} Pages · {note.fileFormat === "zip" ? "ZIP" : "PDF"}
                </span>
              </div>

              <div className="h-[175px] sm:h-[220px] overflow-hidden bg-[#eaf4fc] border-b border-[#e0ecf6]">
                <img
                  src={
                    isSafeHttpUrl(note.coverImageUrl)
                      ? note.coverImageUrl
                      : "/assets/notes-card-cover.jpg"
                  }
                  alt={`${note.title} nursing notes preview`}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="p-5 sm:p-8">
                <h1 className="text-[24px] sm:text-[32px] font-extrabold text-navy leading-tight mb-3">
                  {note.title}
                </h1>

                <NoteMetaBadges note={note} className="mb-5 pb-4 border-b border-[#e5eff8]" />

                <div className="mb-6">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <h2 className="text-[11px] font-bold uppercase tracking-wider text-medblue">
                      Syllabus &amp; What&apos;s Included
                    </h2>
                    {note.description && note.description.length > 240 && (
                      <span className="text-[10.5px] font-semibold text-medmuted">
                        Scroll up / down to read full details ↓
                      </span>
                    )}
                  </div>
                  <div className="p-4 rounded-xl bg-[#f8fbff] border border-[#dce9f5] text-[14px] leading-relaxed text-[#2c4760] whitespace-pre-line break-words max-h-[260px] sm:max-h-[340px] overflow-y-auto overscroll-contain">
                    {note.description}
                  </div>
                </div>

                <div className="bg-[#f4f9fe] border border-[#cfe3f5] rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-medmuted">
                      Instant Download Price
                    </div>
                    <div className="text-[30px] font-extrabold text-medgreen leading-none mt-1">
                      ₹{note.priceInr}
                    </div>
                    <div className="text-[11.5px] text-[#355370] mt-1">
                      Unlimited view-only reading via Order ID · Zero Login Needed
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2.5 w-full sm:w-auto">
                    {hasSafeSample && (
                      <button
                        type="button"
                        onClick={() => setSampleNote(note)}
                        className="inline-flex items-center justify-center gap-2 border-2 border-[#b9d6ee] bg-white hover:bg-[#eaf4fb] text-navy font-bold text-[13.5px] px-5 py-3 rounded-xl cursor-pointer transition-colors"
                      >
                        <Eye className="w-4 h-4 text-medblue" />
                        View Free Sample
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setCheckoutNote(note)}
                      className="inline-flex items-center justify-center gap-2 bg-[#16a34a] hover:bg-[#15803d] text-white font-extrabold text-[15px] px-7 py-3.5 rounded-xl cursor-pointer transition-colors shadow-[0_6px_14px_rgba(22,163,74,0.28)]"
                    >
                      <ShoppingBag className="w-4 h-4" />
                      Buy &amp; Read Now — ₹{note.priceInr}
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 text-[12px] text-medmuted pt-2 border-t border-[#edf4fa]">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-medgreen shrink-0" />
                    Secure Razorpay UPI / Card checkout with automated invoice email
                  </span>
                  <Link
                    to={courseLink}
                    className="text-medblue font-bold hover:underline inline-flex items-center gap-1"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Back to {note.courseName || "All Notes"}
                  </Link>
                </div>
              </div>
            </article>

            {relatedNotes.length > 0 && (
              <div>
                <h2 className="text-[19px] font-bold text-navy mb-3">
                  Related Nursing Notes
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {relatedNotes.map((rel) => {
                    const relMeta = getNoteTypeMeta(rel.noteType);
                    return (
                      <Link
                        key={rel._id || rel.slug}
                        to={`/note/${encodeURIComponent(rel.slug)}`}
                        className={`bg-white border-2 ${relMeta.cardBorder} rounded-xl p-4 hover:shadow-md transition-shadow flex flex-col`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${relMeta.badgeBg} ${relMeta.badgeText} ${relMeta.badgeBorder}`}
                          >
                            {relMeta.defaultIcon} {relMeta.shortLabel}
                          </span>
                          <span className="text-[15px] font-extrabold text-medgreen">
                            ₹{rel.priceInr}
                          </span>
                        </div>
                        <h3 className="text-[14.5px] font-bold text-navy leading-snug mb-1">
                          {rel.title}
                        </h3>
                        <p className="text-[11.5px] text-medmuted line-clamp-2">
                          {rel.courseName} {rel.subject ? `· ${rel.subject}` : ""} · {rel.pageCount} pages
                        </p>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <SamplePreviewModal
        note={sampleNote}
        onClose={() => setSampleNote(null)}
        onBuy={(n) => {
          setSampleNote(null);
          setCheckoutNote(n);
        }}
      />

      <CheckoutModal
        note={checkoutNote}
        onClose={() => setCheckoutNote(null)}
      />
    </section>
  );
}
