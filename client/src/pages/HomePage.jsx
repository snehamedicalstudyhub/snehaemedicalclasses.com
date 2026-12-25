import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  Eye,
  FileArchive,
  FileText,
  HelpCircle,
  Info,
  Search,
  ShieldCheck,
  ShoppingBag,
  X,
} from "lucide-react";
import CheckoutModal from "../components/CheckoutModal";
import NoteDetailsModal from "../components/NoteDetailsModal";
import SamplePreviewModal from "../components/SamplePreviewModal";
import CourseBrowser from "../components/CourseBrowser";
import ExamBrowser from "../components/ExamBrowser";
import HeroBanner from "../components/HeroBanner";
import WelcomeNoticeModal from "../components/WelcomeNoticeModal";
import { getSavedGoogleSession } from "../utils/googleAuth";
import {
  NOTE_TYPES,
  formatMetadataLabel,
  getNoteTypeMeta,
  getTermFieldLabel,
} from "../utils/noteTypes";
import {
  COMPETITIVE_EXAM_COURSE,
  NURSING_COURSES,
  findAnyCourseDefinition,
  getSubjectsForSelection,
  searchCurriculumShortcuts,
} from "../utils/nursingCurriculum";
import {
  EXAM_SEO_ROUTES,
  resolveSeoLandingRoute,
} from "../utils/seoRoutes";
import {
  clearPendingOrder,
  getPendingOrder,
  isSafeHttpUrl,
  parseJsonSafe,
  saveOrderToLocal,
} from "../utils/storage";
import { SOCIAL_LINKS } from "../utils/socialLinks";
import SocialIcon from "../components/SocialIcon";

const INITIAL_GALLERY_COUNT = 5;
const INITIAL_NOTES_COUNT = 4;
const NOTES_LOAD_STEP = 4;

const GALLERY_ITEMS = [
  {
    src: "/assets/gallery/1.jpg",
    alt: "Sneha Dixit receiving Certificate of Presentation at National Conference",
    caption: "National Conference – Certificate of Presentation",
    objectPosition: "50% 20%",
  },
  {
    src: "/assets/gallery/2.jpg",
    alt: "Sneha Dixit receiving stage honour at UPUMS Saifai Nurses Day Celebration",
    caption: "UPUMS Saifai – Nurses Day Stage Honour",
    objectPosition: "50% 35%",
  },
  {
    src: "/assets/gallery/3.jpg",
    alt: "Sneha Dixit receiving appreciation trophy and certificate at Rama University",
    caption: "Rama University – Trophy & Appreciation Award",
    objectPosition: "50% 25%",
  },
  {
    src: "/assets/gallery/4.jpg",
    alt: "Sneha Dixit with medical and nursing faculty team",
    caption: "Academic & Nursing Faculty Meet",
    objectPosition: "50% 25%",
  },
  {
    src: "/assets/gallery/5.jpg",
    alt: "Sneha Dixit speaking on stage at Rama University podium",
    caption: "Rama University – Keynote Stage Address",
    objectPosition: "50% 22%",
  },
  {
    src: "/assets/gallery/6.jpg",
    alt: "Sneha Dixit presenting seminar at Rama University auditorium",
    caption: "Rama University – Seminar Stage Presentation",
    objectPosition: "50% 25%",
  },
  {
    src: "/assets/gallery/7.jpg",
    alt: "Sneha Dixit felicitated with memento trophy by senior nursing faculty",
    caption: "Faculty Felicitation & Trophy Honour",
    objectPosition: "50% 28%",
  },
  {
    src: "/assets/gallery/8.jpg",
    alt: "Sneha Dixit honoured on stage at UPUMS Saifai Nurses Day ceremony",
    caption: "UPUMS Saifai – Stage Felicitation Ceremony",
    objectPosition: "50% 35%",
  },
];

const FAQS = [
  {
    q: "How do I read my PDF notes after payment?",
    a: "Immediately after your Razorpay UPI, Card, or NetBanking payment succeeds, your notes open inside our secure view-only reader on screen—no file download needed.",
  },
  {
    q: "Do I need to create an account or log in?",
    a: "No! Nursing Notes Hub works with zero-login guest checkout. You only enter your Name, Email, and WhatsApp/Phone number so we can generate your unique Order ID (SNH-2026-XXXXXX).",
  },
  {
    q: "What if I close the page or want to read again on my phone/laptop?",
    a: "Click 'Read Notes / Find Order' in the top bar anytime. Enter your Order ID and Email or Phone to open and view your purchased notes anytime—with no view limit.",
  },
  {
    q: "Can I preview the quality before buying?",
    a: "Yes! Every note card includes a 'Free Sample' button that opens a 2-page sample PDF preview in a new tab before you purchase.",
  },
];

export default function HomePage() {
  const { courseSlug, subjectSlug, examSlug } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [notes, setNotes] = useState([]);
  const [availableCourses, setAvailableCourses] = useState([]);
  const [availableSemesters, setAvailableSemesters] = useState([]);
  const [availableSubjects, setAvailableSubjects] = useState([]);
  const [typeCounts, setTypeCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [fetchError, setFetchError] = useState("");
  const [selectedNote, setSelectedNote] = useState(null);
  const [recoveredCheckout, setRecoveredCheckout] = useState(null);
  const [detailsNote, setDetailsNote] = useState(null);
  const [sampleNote, setSampleNote] = useState(null);
  const [youtubeVideos, setYoutubeVideos] = useState([]);
  const [visibleGalleryCount, setVisibleGalleryCount] = useState(
    INITIAL_GALLERY_COUNT
  );
  const [visibleNotesCount, setVisibleNotesCount] = useState(
    INITIAL_NOTES_COUNT
  );
  const [activeGalleryPhoto, setActiveGalleryPhoto] = useState(null);
  const [openingSubject, setOpeningSubject] = useState("");
  const subjectLookupIdRef = useRef(0);

  useEffect(() => {
    const pending = getPendingOrder();
    if (!pending) return;

    let cancelled = false;
    const activeGoogle = getSavedGoogleSession();
    fetch("/api/orders/claim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderNumber: pending.orderNumber,
        razorpayOrderId: pending.razorpayOrderId,
        googleCredential: activeGoogle?.credential || "",
      }),
    })
      .then(async (res) => ({ ok: res.ok, data: await parseJsonSafe(res) }))
      .then(({ ok, data }) => {
        if (cancelled) return;
        if (ok && data.success && data.status === "PAID") {
          clearPendingOrder();
          saveOrderToLocal({
            orderNumber: data.orderNumber,
            noteTitle: data.noteTitle || pending.noteTitle,
            buyerEmail: data.buyerEmail || pending.buyerEmail,
            buyerPhone: data.buyerPhone || pending.buyerPhone,
            amountInr: data.amountInr || pending.amountInr,
            createdAt: new Date().toISOString(),
          });
          setRecoveredCheckout({
            note: {
              _id: pending.noteId,
              title: data.noteTitle || pending.noteTitle,
              priceInr: data.amountInr || pending.amountInr,
              fileFormat: data.fileFormat || pending.fileFormat || "pdf",
              noteType: pending.noteType || "subject",
            },
            paidResult: data,
          });
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  const seoLandingRoute = resolveSeoLandingRoute({
    courseSlug,
    subjectSlug,
    examSlug,
  });

  const routeCourseDef = courseSlug
    ? [
        ...NURSING_COURSES,
        COMPETITIVE_EXAM_COURSE,
      ].find((c) => c.id === courseSlug.toLowerCase()) || null
    : examSlug && seoLandingRoute
      ? COMPETITIVE_EXAM_COURSE
      : null;

  const isSubjectOrExamLanding = Boolean(
    seoLandingRoute && (subjectSlug || examSlug)
  );

  const selectedNoteType = searchParams.get("type") || "all";
  const selectedCourse =
    searchParams.get("course") ||
    (seoLandingRoute ? seoLandingRoute.courseName : routeCourseDef ? routeCourseDef.name : "All");
  const selectedSemester =
    searchParams.get("semester") ||
    (seoLandingRoute?.semesterName && seoLandingRoute.semesterName !== "All"
      ? seoLandingRoute.semesterName
      : "All");
  const selectedSubject =
    searchParams.get("subject") ||
    (seoLandingRoute?.subjectName && seoLandingRoute.subjectName !== "All"
      ? seoLandingRoute.subjectName
      : "All");
  const selectedSort = searchParams.get("sort") || "newest";
  const searchQuery = searchParams.get("q") || "";
  const [searchInput, setSearchInput] = useState(searchQuery);

  useEffect(() => {
    setSearchInput(searchQuery);
  }, [searchQuery]);

  // Keep page title, meta description, keywords, and canonical URL tailored on SEO landing routes
  useEffect(() => {
    if (!seoLandingRoute && !routeCourseDef) return undefined;
    const prevTitle = document.title;
    const descEl = document.querySelector('meta[name="description"]');
    const prevDesc = descEl?.getAttribute("content") || "";
    const keywordsEl = document.querySelector('meta[name="keywords"]');
    const prevKeywords = keywordsEl?.getAttribute("content") || "";
    const canonicalEl = document.querySelector('link[rel="canonical"]');
    const prevCanonical = canonicalEl?.getAttribute("href") || "";

    const subjectPart =
      selectedSubject !== "All" && !subjectSlug ? `${selectedSubject} – ` : "";
    const pageTitle = seoLandingRoute
      ? `${subjectPart}${seoLandingRoute.title}`
      : `${subjectPart}${routeCourseDef.name} PDF Notes Download | Sneha e-Medical Classes`;
    const pageDesc = seoLandingRoute
      ? seoLandingRoute.description
      : `Download ${routeCourseDef.name} (${routeCourseDef.displayTitle || routeCourseDef.fullName}) exam-oriented PDF notes. Preview free 2-page samples and download instantly via UPI.`;

    document.title = pageTitle;
    if (descEl) descEl.setAttribute("content", pageDesc);
    if (keywordsEl && seoLandingRoute?.keywords) {
      keywordsEl.setAttribute("content", seoLandingRoute.keywords);
    }
    if (canonicalEl && seoLandingRoute?.path) {
      canonicalEl.setAttribute(
        "href",
        `${window.location.origin}/${seoLandingRoute.path}`
      );
    } else if (canonicalEl && courseSlug) {
      canonicalEl.setAttribute(
        "href",
        `${window.location.origin}/courses/${encodeURIComponent(courseSlug)}`
      );
    }

    return () => {
      document.title = prevTitle;
      if (descEl && prevDesc) descEl.setAttribute("content", prevDesc);
      if (keywordsEl && prevKeywords) keywordsEl.setAttribute("content", prevKeywords);
      if (canonicalEl && prevCanonical) canonicalEl.setAttribute("href", prevCanonical);
    };
  }, [seoLandingRoute, routeCourseDef, selectedSubject, courseSlug, subjectSlug]);

  // Scroll visitors arriving from Google on a dedicated subject or exam URL straight to the buyable notes
  useEffect(() => {
    if (!isSubjectOrExamLanding) return;
    const timer = setTimeout(() => {
      const el = document.getElementById("notes-results");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 180);
    return () => clearTimeout(timer);
  }, [isSubjectOrExamLanding, courseSlug, subjectSlug, examSlug]);

  function updateFilterParams(updates, { replace = false } = {}) {
    const switchingAwayFromLanding =
      Boolean(courseSlug || subjectSlug || examSlug) &&
      ((updates.course && updates.course !== selectedCourse) ||
        (seoLandingRoute?.semesterName &&
          seoLandingRoute.semesterName !== "All" &&
          updates.semester &&
          updates.semester !== selectedSemester) ||
        (seoLandingRoute?.subjectName &&
          seoLandingRoute.subjectName !== "All" &&
          updates.subject &&
          updates.subject !== selectedSubject));

    if (switchingAwayFromLanding) {
      const next = new URLSearchParams(searchParams);
      if (selectedCourse !== "All" && !updates.course) {
        next.set("course", selectedCourse);
      }
      for (const [key, val] of Object.entries(updates)) {
        const str = String(val || "").trim();
        if (
          !str ||
          str === "all" ||
          str === "All" ||
          (key === "sort" && str === "newest")
        ) {
          next.delete(key);
        } else {
          next.set(key, str);
        }
      }
      const qs = next.toString();
      navigate(qs ? `/?${qs}` : "/");
      return;
    }

    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        for (const [key, val] of Object.entries(updates)) {
          const str = String(val || "").trim();
          if (
            !str ||
            str === "all" ||
            str === "All" ||
            (key === "sort" && str === "newest")
          ) {
            next.delete(key);
          } else {
            next.set(key, str);
          }
        }
        return next;
      },
      { preventScrollReset: true, replace }
    );
  }

  useEffect(() => {
    if (searchInput === searchQuery) return;
    const timer = setTimeout(() => {
      updateFilterParams({ q: searchInput }, { replace: true });
    }, 220);
    return () => clearTimeout(timer);
  }, [searchInput, searchQuery]);

  const hasActiveFilter =
    selectedNoteType !== "all" ||
    selectedCourse !== "All" ||
    selectedSemester !== "All" ||
    selectedSubject !== "All" ||
    selectedSort !== "newest" ||
    Boolean(searchQuery.trim());

  function resetAllFilters() {
    setSearchInput("");
    if (courseSlug || subjectSlug || examSlug) {
      navigate("/");
      return;
    }
    setSearchParams(new URLSearchParams(), { preventScrollReset: true });
  }

  async function handleSelectFinalSubject({ course, semester, subject, scrollToResults }) {
    if (!subject || subject === "All") {
      updateFilterParams({
        ...(course ? { course } : {}),
        ...(semester !== undefined ? { semester } : {}),
        subject: "All",
        q: "",
      });
      if (scrollToResults) {
        scrollToNotesResults();
      }
      return;
    }

    const requestId = subjectLookupIdRef.current + 1;
    subjectLookupIdRef.current = requestId;
    setOpeningSubject(subject);

    try {
      const params = new URLSearchParams();
      if (course && course !== "All") params.set("course", course);
      if (semester && semester !== "All") params.set("semester", semester);
      params.set("subject", subject);

      const res = await fetch(`/api/notes?${params.toString()}`);
      const data = await parseJsonSafe(res);
      if (subjectLookupIdRef.current !== requestId) return;

      const list = res.ok && Array.isArray(data.notes) ? data.notes : [];
      const targetNote =
        list.find((n) => n.noteType === "subject") || list[0] || null;

      if (targetNote?.slug) {
        setOpeningSubject("");
        navigate(`/note/${encodeURIComponent(targetNote.slug)}`);
        return;
      }
    } catch {
      // Fall back to main notes filter below if lookup fails
    }

    if (subjectLookupIdRef.current !== requestId) return;
    setOpeningSubject("");
    updateFilterParams({
      ...(course ? { course } : {}),
      ...(semester !== undefined ? { semester } : {}),
      subject,
      q: "",
    });
    if (scrollToResults) {
      scrollToNotesResults();
    }
  }

  function scrollToNotesResults() {
    setTimeout(() => {
      const el = document.getElementById("notes-results");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  }

  const courseDropdownOptions = [
    ...new Set([
      ...NURSING_COURSES.map((c) => c.name),
      COMPETITIVE_EXAM_COURSE.name,
      ...availableCourses,
    ]),
  ];

  const activeCurriculumCourse = findAnyCourseDefinition(selectedCourse);
  const semesterDropdownOptions = [
    ...new Set([
      ...(activeCurriculumCourse
        ? activeCurriculumCourse.terms.map((t) => t.name)
        : []),
      ...availableSemesters,
    ]),
  ];

  const subjectDropdownOptions = [
    ...new Set([
      ...getSubjectsForSelection(selectedCourse, selectedSemester),
      ...availableSubjects,
    ]),
  ].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));

  const searchShortcuts = searchCurriculumShortcuts(searchInput, 5);

  useEffect(() => {
    fetch("/api/youtube")
      .then((r) => (r.ok ? r.json() : { videos: [] }))
      .then((d) => {
        if (Array.isArray(d.videos)) setYoutubeVideos(d.videos);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setVisibleNotesCount(INITIAL_NOTES_COUNT);
  }, [
    selectedNoteType,
    selectedCourse,
    selectedSemester,
    selectedSubject,
    selectedSort,
    searchQuery,
  ]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadNotes() {
      setLoading(true);
      setFetchError("");
      try {
        const params = new URLSearchParams();
        if (selectedNoteType !== "all") params.set("noteType", selectedNoteType);
        if (selectedCourse !== "All") params.set("course", selectedCourse);
        if (selectedSemester !== "All") params.set("semester", selectedSemester);
        if (selectedSubject !== "All") params.set("subject", selectedSubject);
        if (selectedSort !== "newest") params.set("sort", selectedSort);
        if (searchQuery.trim()) params.set("search", searchQuery.trim());

        const res = await fetch(`/api/notes?${params.toString()}`, {
          signal: controller.signal,
        });
        const data = await parseJsonSafe(res);

        if (!res.ok) {
          throw new Error(data.error || "Unable to load notes catalog.");
        }

        setNotes(Array.isArray(data.notes) ? data.notes : []);
        if (data.facets) {
          setAvailableCourses(
            Array.isArray(data.facets.courses) ? data.facets.courses : []
          );
          setAvailableSemesters(
            Array.isArray(data.facets.semesters) ? data.facets.semesters : []
          );
          setAvailableSubjects(
            Array.isArray(data.facets.subjects) ? data.facets.subjects : []
          );
          if (data.facets.countsByType) {
            setTypeCounts(data.facets.countsByType);
          }
        }
      } catch (err) {
        if (err.name === "AbortError") return;
        setNotes([]);
        setFetchError(err.message || "Unable to load notes catalog.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
          setHasLoadedOnce(true);
        }
      }
    }

    loadNotes();

    return () => {
      controller.abort();
    };
  }, [
    selectedNoteType,
    selectedCourse,
    selectedSemester,
    selectedSubject,
    selectedSort,
    searchQuery,
  ]);

  return (
    <>
      <HeroBanner />

      {/* TRUST STRIP */}
      <div className="bg-navy-deep py-3.5 px-3 text-[#eaf6ff] text-[12px] font-bold">
        <div className="wrap flex justify-around gap-3 flex-wrap">
          <span>✦ Quality Nursing Notes</span>
          <span>✦ Instant Razorpay UPI Delivery</span>
          <span>✦ Free 2-Page Sample Preview</span>
          <span>✦ Unlimited Order ID View Access</span>
        </div>
      </div>

      {/* YOUTUBE BANNER & LATEST VIDEOS */}
      <section className="yt-banner py-12 border-t border-[#1e5794]" id="youtube">
        <div className="wrap flex flex-col md:flex-row items-start md:items-center gap-6">
          <div className="w-[70px] h-[52px] bg-[#f12c40] rounded-[14px] grid place-items-center text-[26px] shrink-0">
            ▶
          </div>
          <div>
            <span className="text-[10px] tracking-[2px] text-[#ffdf72] font-bold uppercase">
              WATCH • LEARN • REVISE
            </span>
            <h2 className="text-[26px] md:text-[29px] font-bold my-1.5">
              Continue learning on YouTube
            </h2>
            <p className="text-[#e0efff] text-[13px] leading-[1.6] max-w-[600px]">
              Visit Sneha e-Medical Classes for nursing lectures, exam
              preparation and subject-wise playlists.
            </p>
          </div>
          <a
            href="https://www.youtube.com/@snehaemedicalclasses"
            target="_blank"
            rel="noreferrer"
            className="md:ml-auto whitespace-nowrap rounded-lg px-5 py-3.5 font-bold text-[13px] bg-[#f12c40] text-white hover:brightness-95 transition"
          >
            Subscribe on YouTube ↗
          </a>
        </div>

        {youtubeVideos.length > 0 && (
          <div className="wrap mt-8">
            <div className="text-[11px] tracking-[1.8px] uppercase font-bold text-[#ffdf72] mb-3.5">
              LATEST LECTURES &amp; SHORTS FROM OUR CHANNEL
            </div>
            <div className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar gap-3.5 pb-2 -mx-1 px-1 sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:overflow-visible sm:mx-0 sm:px-0">
              {youtubeVideos.map((video) => (
                <a
                  key={video.id}
                  href={video.url}
                  target="_blank"
                  rel="noreferrer"
                  className="min-w-[255px] w-[78%] sm:w-auto shrink-0 snap-start bg-white text-navy rounded-[13px] overflow-hidden border border-[#ffffff2b] shadow-lg hover:-translate-y-0.5 transition-transform flex flex-col"
                >
                  <div className="relative aspect-video bg-[#082d5a] overflow-hidden">
                    <img
                      src={video.thumbnailUrl}
                      alt={video.title}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute inset-0 flex items-center justify-center bg-black/20">
                      <span className="w-11 h-8 rounded-lg bg-[#f12c40] text-white grid place-items-center text-[14px] shadow-md">
                        ▶
                      </span>
                    </span>
                  </div>
                  <div className="p-3.5 flex-1 flex flex-col">
                    <h3 className="text-[13px] font-bold text-navy leading-snug line-clamp-2 mb-2">
                      {video.title}
                    </h3>
                    <div className="mt-auto flex items-center justify-between text-[11px] text-medmuted">
                      <span>
                        {video.publishedAt &&
                        !Number.isNaN(Date.parse(video.publishedAt))
                          ? new Date(video.publishedAt).toLocaleDateString(
                              "en-IN",
                              {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              }
                            )
                          : "Latest video"}
                      </span>
                      <span className="text-[#f12c40] font-bold">
                        Watch ↗
                      </span>
                    </div>
                  </div>
                </a>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 3-STEP COURSE -> YEAR/SEMESTER -> SUBJECT BROWSER (Right below YouTube Channel) */}
      <section
        id="course-finder"
        className="scroll-mt-20 py-10 md:py-12 bg-gradient-to-br from-[#d9eeff] via-[#e4f5f7] to-[#d6ebff] border-y border-[#b5d8f6]"
      >
        <div className="wrap">
          <div className="text-center mx-auto mb-6 max-w-[720px]">
            <span className="inline-block bg-navy text-medgold text-[10px] tracking-[1.8px] font-bold uppercase px-3 py-1 rounded-full">
              INSTANT PDF NOTES STORE
            </span>
            <h2 className="text-[28px] sm:text-[34px] font-extrabold text-navy mt-2.5 mb-2 leading-tight">
              Buy Subject Notes <span className="text-medpink">at ₹49 to ₹99</span>
            </h2>
            <p className="text-[#2b4d6d] text-[13.5px] sm:text-[14.5px] leading-[1.6]">
              Select your Nursing Course, Year/Semester &amp; Subject to
              preview free samples and buy exam-ready PDF notes —{" "}
              <b>Topic PDFs</b> · <b>1 Complete Unit</b> ·{" "}
              <b>Complete Subject</b> · <b>Complete Semester</b>.
            </p>
          </div>

          <CourseBrowser
            selectedCourse={selectedCourse}
            selectedSemester={selectedSemester}
            selectedSubject={selectedSubject}
            openingSubject={openingSubject}
            onSelectCourse={(courseName) =>
              updateFilterParams({
                course: courseName,
                semester: "All",
                subject: "All",
              })
            }
            onSelectSemester={(semName) =>
              updateFilterParams({
                semester: semName,
                subject: "All",
              })
            }
            onSelectSubject={(subjectName, opts = {}) =>
              handleSelectFinalSubject({
                course: selectedCourse,
                semester: selectedSemester,
                subject: subjectName,
                scrollToResults: opts.scrollToResults,
              })
            }
            onResetCourseFlow={() =>
              updateFilterParams({
                course: "All",
                semester: "All",
                subject: "All",
              })
            }
          />
        </div>
      </section>

      {/* COMPETITIVE EXAMS PDF FINDER (NORCET, UPUMS, RML, DSSSB, RRB, KGMU, SGPGI, GMCH & Others) */}
      <section
        id="competitive-exams"
        className="scroll-mt-20 py-10 md:py-12 bg-gradient-to-br from-[#dffaf5] via-[#ecfdf9] to-[#e4f5ff] border-b border-[#9ee6d9]"
      >
        <div className="wrap">
          <div className="text-center mx-auto mb-6 max-w-[740px]">
            <span className="inline-block bg-[#0f766e] text-[#ffd75e] text-[10px] tracking-[1.8px] font-bold uppercase px-3 py-1 rounded-full">
              COMPETITIVE EXAMS PDF STORE
            </span>
            <h2 className="text-[27px] sm:text-[34px] font-extrabold text-navy mt-2.5 mb-2 leading-tight">
              Competitive Exams <span className="text-medpink">Course PDFs</span>
            </h2>
            <p className="text-[#285e59] text-[13.5px] sm:text-[14.5px] leading-[1.6]">
              Dedicated preparation PDFs for{" "}
              <b>NORCET, UPUMS, RML, DSSSB, RRB, KGMU, SGPGI, GMCH &amp; Others</b>{" "}
              — choose <b>Nursing</b> or <b>Non Nursing</b> subjects below.
            </p>
          </div>

          <ExamBrowser
            selectedCourse={selectedCourse}
            selectedSemester={selectedSemester}
            selectedSubject={selectedSubject}
            openingSubject={openingSubject}
            onSelectExamCourse={(examCourseName) =>
              updateFilterParams({
                course: examCourseName,
                semester: "All",
                subject: "All",
              })
            }
            onSelectBranch={(branchName, opts = {}) => {
              updateFilterParams({
                course: COMPETITIVE_EXAM_COURSE.name,
                semester: branchName,
                subject: "All",
              });
              if (opts.scrollToResults) {
                scrollToNotesResults();
              }
            }}
            onSelectSubject={(subjectName, opts = {}) =>
              handleSelectFinalSubject({
                course: COMPETITIVE_EXAM_COURSE.name,
                semester: "All",
                subject: subjectName,
                scrollToResults: opts.scrollToResults,
              })
            }
            onResetExamFlow={() =>
              updateFilterParams({
                course: "All",
                semester: "All",
                subject: "All",
              })
            }
          />
        </div>
      </section>

      {/* SERVICES SECTION */}
      <section id="services" className="py-6 md:py-8">
        <div className="wrap">
          <div className="text-center mx-auto mb-4 md:mb-5 max-w-[620px]">
            <span className="text-[9.5px] tracking-[2px] text-medblue font-bold uppercase">
              LEARN WITHOUT LIMITS
            </span>
            <h2 className="text-[21px] sm:text-[25px] font-bold text-navy my-1">
              Everything you need to{" "}
              <span className="text-medpink">move forward</span>
            </h2>
            <p className="text-medmuted leading-[1.5] text-[12px] sm:text-[13px]">
              Structured study resources crafted for nursing and medical students
              across India.
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
            {[
              {
                icon: "▤",
                title: "Digital PDF Notes",
                desc: "High-yield notes with instant access after checkout.",
              },
              {
                icon: "✎",
                title: "Exam Preparation",
                desc: "University patterns & NORCET bullet points for fast revision.",
              },
              {
                icon: "▣",
                title: "Courses & Subjects",
                desc: "For B.Sc., GNM, ANM, M.Sc. & competitive nursing exams.",
              },
              {
                icon: "▶",
                title: "Video Lectures",
                desc: "Pair your PDF notes with Sneha e-Medical Classes YouTube.",
              },
            ].map((item) => (
              <article
                key={item.title}
                className="p-3 sm:p-4 border border-[#e1ebf3] rounded-[11px] bg-gradient-to-br from-white to-[#f5faff]"
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <div className="w-8 h-8 rounded-[9px] bg-[#e4f3ff] grid place-items-center text-[15px] shrink-0">
                    {item.icon}
                  </div>
                  <h3 className="text-[12.5px] sm:text-[14px] font-bold text-navy leading-tight">
                    {item.title}
                  </h3>
                </div>
                <p className="text-[11px] sm:text-[11.5px] leading-[1.4] text-medmuted">
                  {item.desc}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* STOREFRONT NOTES SECTION */}
      <section
        className="bg-gradient-to-b from-[#eaf4ff] via-[#f1f8ff] to-[#f5faff] py-10 md:py-14 border-t border-[#cbe2f8]"
        id="notes"
      >
        <div className="wrap">
          <div className="text-center mx-auto mb-5 sm:mb-7 max-w-[760px]">
            <span className="inline-block bg-navy text-medgold text-[10px] tracking-[1.8px] font-bold uppercase px-3 py-1 rounded-full">
              ALL NOTES STORE · INSTANT PDF &amp; ZIP DELIVERY
            </span>
            <h2 className="text-[27px] sm:text-[34px] font-extrabold text-navy mt-2.5 mb-2 leading-tight">
              Buy Any Type of <span className="text-medpink">Notes</span>
            </h2>
            <p className="text-[#2b4d6d] leading-[1.6] text-[13px] sm:text-[14.5px]">
              Browse &amp; buy Topic PDFs (<b>₹9–₹19</b>), Complete Units (<b>₹19–₹39</b>),
              Complete Subjects (<b>₹49–₹99</b>), Full Semesters (<b>Full Bundle</b>), or
              Course Bundles — preview free samples &amp; download instantly.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 mt-3 text-[10.5px] sm:text-[11.5px] font-bold">
              <span className="bg-white border border-[#cde2f6] text-navy px-2.5 py-1 rounded-full">
                ✓ Instant Razorpay UPI
              </span>
              <span className="bg-white border border-[#cde2f6] text-navy px-2.5 py-1 rounded-full">
                ✓ Free Sample Preview
              </span>
              <span className="bg-white border border-[#cde2f6] text-navy px-2.5 py-1 rounded-full">
                ✓ Unlimited Order ID View Access
              </span>
              <span className="bg-white border border-[#cde2f6] text-navy px-2.5 py-1 rounded-full">
                ✓ Zero Login
              </span>
            </div>
          </div>

          {fetchError && (
            <div className="mb-5 p-3.5 rounded-xl bg-[#fff1f4] border border-[#f8c7d4] text-[#9e1c40] text-[12px]">
              Unable to load notes right now: {fetchError}
            </div>
          )}

          <div id="notes-results" className="scroll-mt-24" />

          {/* Color-Coded Note Type & Pricing Quick Cards (fits 100% inside screen) */}
          <div className="grid grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-2.5 mb-4 sm:mb-6">
            <button
              type="button"
              onClick={() => updateFilterParams({ type: "all" })}
              className={`p-2 sm:p-3 rounded-xl border text-left transition-all cursor-pointer ${
                selectedNoteType === "all"
                  ? "bg-navy text-white border-navy shadow-md"
                  : "bg-white text-navy border-[#d5e3ef] hover:border-medblue"
              }`}
            >
              <div className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider opacity-80 truncate">
                Browse All
              </div>
              <div className="text-[12px] sm:text-[14px] font-bold mt-0.5 truncate">
                All Notes
              </div>
              <div className="text-[10px] sm:text-[11px] opacity-80 mt-0.5 truncate">
                Full Catalog
              </div>
            </button>

            {NOTE_TYPES.map((t) => {
              const active = selectedNoteType === t.value;
              const count = Number(typeCounts[t.value] || 0);
              return (
                <button
                  key={t.value}
                  type="button"
                  onClick={() =>
                    updateFilterParams({ type: active ? "all" : t.value })
                  }
                  className={`p-2 sm:p-3 rounded-xl border text-left transition-all cursor-pointer relative overflow-hidden ${
                    active
                      ? `${t.badgeBg} ${t.badgeText} ${t.badgeBorder} ring-2 ${t.cardRing} shadow-sm`
                      : "bg-white text-navy border-[#d5e3ef] hover:border-medblue"
                  }`}
                >
                  <div
                    className={`absolute top-0 left-0 right-0 h-1 ${t.accentBar}`}
                  />
                  <div className="flex items-center justify-between gap-1 mt-0.5">
                    <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider opacity-80 truncate">
                      {t.defaultIcon} {t.shortLabel}
                    </span>
                    {count > 0 && (
                      <>
                        {" "}
                        <span
                          aria-hidden="true"
                          className="text-[9px] font-extrabold bg-[#eef5fb] text-navy px-1.5 py-0.5 rounded-full shrink-0"
                        >
                          {count}
                        </span>
                      </>
                    )}
                  </div>
                  <div className="text-[11.5px] sm:text-[13px] font-bold mt-0.5 leading-tight truncate">
                    {t.label}
                  </div>
                  <div className="text-[10.5px] sm:text-[12px] font-bold text-medgreen mt-0.5 sm:mt-1 truncate">
                    {t.priceLabel}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Redesigned Unified Search & 4-Way Filter Hub */}
          <div className="bg-white border-2 border-[#c9e1f6] rounded-2xl p-3 sm:p-4 mb-5 shadow-[0_6px_18px_#173d5b0d]">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-medblue">
                Smart Search &amp; Filter All Notes
              </span>
              <span className="text-[10.5px] text-medmuted font-semibold">
                Try &ldquo;OBG&rdquo;, &ldquo;NORCET&rdquo;, &ldquo;MSN&rdquo;, &ldquo;Sem 3&rdquo;, &ldquo;Maths&rdquo;
              </span>
            </div>

            {/* Smart Search Input with Quick-Clear */}
            <div className="relative mb-2.5">
              <Search className="w-4 h-4 text-medmuted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search any course, exam (NORCET/RML), subject, unit, or topic..."
                className="w-full pl-10 pr-9 py-2.5 border border-[#d5e3ef] bg-[#fbfdff] rounded-xl text-[13.5px] focus:outline-none focus:border-medblue"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput("");
                    updateFilterParams({ q: "" }, { replace: true });
                  }}
                  aria-label="Clear search query"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-medmuted hover:bg-[#eaf4fb] hover:text-navy cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Live Instant Curriculum Shortcuts while typing */}
            {searchShortcuts.length > 0 && (
              <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-medmuted mr-0.5">
                  Quick Jump:
                </span>
                {searchShortcuts.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setSearchInput("");
                      updateFilterParams({
                        course: item.course,
                        semester: item.semester,
                        subject: item.subject,
                        q: "",
                      });
                    }}
                    className="inline-flex items-center gap-1 bg-[#eef7ff] hover:bg-[#dceeff] text-navy border border-[#c7e0f7] px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer transition-colors"
                  >
                    <span className="text-medblue">{item.badge}:</span>
                    <span>{item.subject}</span>
                  </button>
                ))}
              </div>
            )}

            {/* 4-Way Cascading Dropdowns: Course -> Year/Sem/Category -> Subject -> Sort */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-2.5">
              <select
                value={selectedCourse}
                onChange={(e) =>
                  updateFilterParams({
                    course: e.target.value,
                    semester: "All",
                    subject: "All",
                  })
                }
                aria-label="Filter by course or exam"
                className="w-full px-2.5 sm:px-3 py-2 border border-[#d5e3ef] bg-[#fbfdff] rounded-lg text-[12px] sm:text-[13px] font-bold text-navy focus:outline-none focus:border-medblue"
              >
                <option value="All">All Courses &amp; Exams</option>
                {courseDropdownOptions.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <select
                value={selectedSemester}
                onChange={(e) =>
                  updateFilterParams({
                    semester: e.target.value,
                    subject: "All",
                  })
                }
                aria-label="Filter by year, semester, or exam category"
                className="w-full px-2.5 sm:px-3 py-2 border border-[#d5e3ef] bg-[#fbfdff] rounded-lg text-[12px] sm:text-[13px] font-bold text-navy focus:outline-none focus:border-medblue"
              >
                <option value="All">{getTermFieldLabel(selectedCourse)}</option>
                {semesterDropdownOptions.map((sem) => (
                  <option key={sem} value={sem}>
                    {formatMetadataLabel("Semester", sem)}
                  </option>
                ))}
              </select>

              <select
                value={selectedSubject}
                onChange={(e) =>
                  updateFilterParams({
                    subject: e.target.value,
                  })
                }
                aria-label="Filter by subject"
                className="w-full px-2.5 sm:px-3 py-2 border border-[#d5e3ef] bg-[#fbfdff] rounded-lg text-[12px] sm:text-[13px] font-bold text-navy focus:outline-none focus:border-medblue"
              >
                <option value="All">All Subjects</option>
                {subjectDropdownOptions.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>

              <select
                value={selectedSort}
                onChange={(e) =>
                  updateFilterParams({
                    sort: e.target.value,
                  })
                }
                aria-label="Sort notes"
                className="w-full px-2.5 sm:px-3 py-2 border border-[#d5e3ef] bg-[#fbfdff] rounded-lg text-[12px] sm:text-[13px] font-bold text-navy focus:outline-none focus:border-medblue"
              >
                <option value="newest">Sort: Newest First</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>

            {/* Active Filter Chips & Result Summary */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 mt-3 pt-2.5 border-t border-[#edf4fa] text-[12px] font-bold text-medmuted">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-navy">
                  {loading
                    ? "Loading..."
                    : `${notes.length} ${notes.length === 1 ? "note" : "notes"} found`}
                </span>

                {selectedNoteType !== "all" && (
                  <button
                    type="button"
                    onClick={() => updateFilterParams({ type: "all" })}
                    className="inline-flex items-center gap-1 bg-[#f5f3ff] text-[#6d28d9] border border-[#ddd6fe] px-2.5 py-0.5 rounded-full text-[11px] font-bold cursor-pointer hover:brightness-95"
                  >
                    Type: {getNoteTypeMeta(selectedNoteType).label}
                    <X className="w-3 h-3" />
                  </button>
                )}

                {selectedCourse !== "All" && (
                  <button
                    type="button"
                    onClick={() =>
                      updateFilterParams({
                        course: "All",
                        semester: "All",
                        subject: "All",
                      })
                    }
                    className="inline-flex items-center gap-1 bg-[#eef7ff] text-navy border border-[#c7e0f7] px-2.5 py-0.5 rounded-full text-[11px] font-bold cursor-pointer hover:bg-[#dceeff]"
                  >
                    {selectedCourse}
                    <X className="w-3 h-3" />
                  </button>
                )}

                {selectedSemester !== "All" && (
                  <button
                    type="button"
                    onClick={() =>
                      updateFilterParams({ semester: "All", subject: "All" })
                    }
                    className="inline-flex items-center gap-1 bg-[#fff5f8] text-medpink border border-[#fbd9e5] px-2.5 py-0.5 rounded-full text-[11px] font-bold cursor-pointer hover:brightness-95"
                  >
                    {formatMetadataLabel("Semester", selectedSemester)}
                    <X className="w-3 h-3" />
                  </button>
                )}

                {selectedSubject !== "All" && (
                  <button
                    type="button"
                    onClick={() => updateFilterParams({ subject: "All" })}
                    className="inline-flex items-center gap-1 bg-[#eaf5ff] text-medblue border border-[#cfe3f5] px-2.5 py-0.5 rounded-full text-[11px] font-bold cursor-pointer hover:bg-[#dceeff]"
                  >
                    Subject: {selectedSubject}
                    <X className="w-3 h-3" />
                  </button>
                )}

                {searchQuery.trim() && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchInput("");
                      updateFilterParams({ q: "" });
                    }}
                    className="inline-flex items-center gap-1 bg-[#fff8e1] text-[#8a5b00] border border-[#f5d46b] px-2.5 py-0.5 rounded-full text-[11px] font-bold cursor-pointer hover:brightness-95"
                  >
                    Search: &ldquo;{searchQuery.trim()}&rdquo;
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="text-medpink hover:underline cursor-pointer shrink-0"
                >
                  Clear All
                </button>
              )}
            </div>
          </div>

          {/* Note Cards Grid */}
          {loading && (!hasLoadedOnce || notes.length === 0) ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
              {[1, 2, 3, 4].map((skeleton) => (
                <div
                  key={skeleton}
                  className="bg-white border border-[#e0eaf2] rounded-[13px] h-[210px] animate-pulse p-3.5"
                >
                  <div className="h-[34px] bg-[#eaf4fc] rounded-lg mb-3" />
                  <div className="h-4 bg-[#eaf4fc] rounded w-3/4 mb-2" />
                  <div className="h-3 bg-[#f1f6fb] rounded w-full mb-2" />
                  <div className="h-3 bg-[#f1f6fb] rounded w-5/6" />
                </div>
              ))}
            </div>
          ) : notes.length === 0 ? (
            <div className="bg-white border border-[#e0eaf2] rounded-[13px] p-10 text-center">
              {!hasActiveFilter ? (
                <>
                  <p className="text-navy font-bold text-[16px] mb-1">
                    Nursing PDF notes are being added shortly.
                  </p>
                  <p className="text-medmuted text-[13px]">
                    Please check back soon or watch our latest YouTube lectures
                    above.
                  </p>
                </>
              ) : (
                <>
                  <p className="text-navy font-bold text-[16px] mb-1">
                    No nursing notes matched your current filter.
                  </p>
                  <p className="text-medmuted text-[13px] mb-4">
                    {searchQuery.trim() &&
                    (selectedCourse !== "All" ||
                      selectedNoteType !== "all" ||
                      selectedSubject !== "All")
                      ? `You searched "${searchQuery.trim()}" while another Course/Type filter is active.`
                      : "Try clearing your filters or selecting another course/subject above."}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    {searchQuery.trim() &&
                      (selectedCourse !== "All" ||
                        selectedNoteType !== "all" ||
                        selectedSubject !== "All") && (
                        <button
                          type="button"
                          onClick={() =>
                            updateFilterParams({
                              type: "all",
                              course: "All",
                              semester: "All",
                              subject: "All",
                            })
                          }
                          className="bg-medblue hover:bg-[#056399] text-white font-bold text-[12px] px-4 py-2.5 rounded-lg cursor-pointer"
                        >
                          Search &ldquo;{searchQuery.trim()}&rdquo; Across All Courses
                        </button>
                      )}
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className="bg-navy text-white font-bold text-[12px] px-4 py-2.5 rounded-lg cursor-pointer"
                    >
                      Reset All Filters
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <>
              <div
                className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4 transition-opacity ${
                  loading ? "opacity-60 pointer-events-none" : "opacity-100"
                }`}
              >
                {notes.slice(0, visibleNotesCount).map((note) => {
                const typeMeta = getNoteTypeMeta(note.noteType);
                const hasSafeSample = isSafeHttpUrl(note.samplePdfUrl);
                const hasSafeCover = isSafeHttpUrl(note.coverImageUrl);
                return (
                <article
                  key={note._id || note.slug}
                  className={`bg-white border-2 ${typeMeta.cardBorder} rounded-[13px] overflow-hidden shadow-[0_5px_16px_#173d5b0b] flex flex-col hover:shadow-[0_10px_24px_#173d5b18] transition-shadow`}
                >
                  {/* Colored Note Type Banner with Bold Type Text */}
                  <div
                    className={`${typeMeta.accentBar} text-white px-3 py-2 flex items-center justify-between gap-2`}
                  >
                    <span className="text-[12px] sm:text-[13px] font-extrabold tracking-wide uppercase truncate">
                      {typeMeta.defaultIcon} {typeMeta.label}
                    </span>
                    <span className="bg-white/20 text-white px-2 py-0.5 rounded-full text-[9.5px] font-bold inline-flex items-center gap-1 shrink-0">
                      {note.fileFormat === "zip" ? (
                        <FileArchive className="w-3 h-3" />
                      ) : (
                        <FileText className="w-3 h-3" />
                      )}
                      {note.pageCount}p · {note.fileFormat === "zip" ? "ZIP" : "PDF"}
                    </span>
                  </div>

                  {/* Real Nursing Notes Product Image */}
                  <Link
                    to={`/note/${encodeURIComponent(note.slug)}`}
                    className="relative block h-[126px] sm:h-[134px] overflow-hidden bg-[#eaf4fc] border-b border-[#e0ecf6] group"
                  >
                    <img
                      src={
                        hasSafeCover
                          ? note.coverImageUrl
                          : "/assets/notes-card-cover.jpg"
                      }
                      alt={`${note.title} nursing notes preview`}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                    <div className="absolute inset-x-0 bottom-0 h-11 bg-gradient-to-t from-[#081f38]/80 to-transparent pointer-events-none" />
                    <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between gap-2 text-[10px] font-extrabold text-white">
                      <span className="bg-[#092f61]/85 backdrop-blur-xs px-2 py-0.5 rounded-full uppercase tracking-wide truncate">
                        {note.courseName || "Nursing Notes"}
                      </span>
                      <span className="bg-[#16a34a] px-2 py-0.5 rounded-full uppercase tracking-wide shrink-0 shadow-xs">
                        Instant {note.fileFormat === "zip" ? "ZIP" : "PDF"}
                      </span>
                    </div>
                  </Link>

                  {/* Card Body */}
                  <div className="p-3.5 sm:p-4 flex-1 flex flex-col">
                    <div className="flex flex-wrap gap-1 mb-1.5">
                      {note.subject && (
                        <span className="bg-[#f2f8fd] text-medblue border border-[#dcebf7] px-1.5 py-0.5 rounded text-[9.5px] font-bold">
                          {note.subject}
                        </span>
                      )}
                      {note.semesterName ? (
                        <span className="bg-[#fff5f8] text-medpink border border-[#fbd9e5] px-1.5 py-0.5 rounded text-[9.5px] font-bold">
                          {formatMetadataLabel("Semester", note.semesterName)}
                        </span>
                      ) : note.semesterOrExam ? (
                        <span className="bg-[#fff5f8] text-medpink border border-[#fbd9e5] px-1.5 py-0.5 rounded text-[9.5px] font-bold">
                          {note.semesterOrExam}
                        </span>
                      ) : null}
                      {note.unitName && (
                        <span className="bg-[#eefcf4] text-[#15803d] border border-[#bbf7d0] px-1.5 py-0.5 rounded text-[9.5px] font-bold">
                          {formatMetadataLabel("Unit", note.unitName)}
                        </span>
                      )}
                      {note.topicName && (
                        <span className="bg-[#f5f3ff] text-[#6d28d9] border border-[#ddd6fe] px-1.5 py-0.5 rounded text-[9.5px] font-bold">
                          {formatMetadataLabel("Topic", note.topicName)}
                        </span>
                      )}
                    </div>

                    <h3 className="text-[15px] font-extrabold text-navy leading-snug mb-1 line-clamp-2">
                      <Link
                        to={`/note/${encodeURIComponent(note.slug)}`}
                        className="hover:text-medblue hover:underline"
                      >
                        {note.title}
                      </Link>
                    </h3>
                    <p className="text-[11.5px] leading-[1.45] text-medmuted mb-3 line-clamp-2">
                      {note.description}
                    </p>

                    <div className="mt-auto pt-2.5 border-t border-[#e8f1f9] space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="text-[22px] font-extrabold text-[#15803d] leading-none">
                            ₹{note.priceInr}
                          </div>
                          <div className="text-[9.5px] font-bold text-medmuted mt-0.5">
                            View-Only · Unlimited via Order ID
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => setDetailsNote(note)}
                            className="inline-flex items-center justify-center gap-1 border border-[#cfe1f0] bg-[#f7fbff] hover:bg-[#eaf4fb] text-navy font-bold text-[11px] py-1.5 px-2.5 rounded-lg transition-colors cursor-pointer"
                          >
                            <Info className="w-3 h-3 text-medblue shrink-0" />
                            Details
                          </button>
                          {hasSafeSample && (
                            <button
                              type="button"
                              onClick={() => setSampleNote(note)}
                              className="inline-flex items-center justify-center gap-1 border border-[#cfe1f0] bg-[#f7fbff] hover:bg-[#eaf4fb] text-navy font-bold text-[11px] py-1.5 px-2.5 rounded-lg transition-colors cursor-pointer"
                            >
                              <Eye className="w-3 h-3 text-medblue shrink-0" />
                              Sample
                            </button>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedNote(note)}
                        className="w-full bg-[#16a34a] hover:bg-[#15803d] active:scale-[0.99] text-white font-extrabold text-[14px] py-3 px-4 rounded-xl shadow-[0_6px_14px_rgba(22,163,74,0.28)] inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
                      >
                        <ShoppingBag className="w-4 h-4 shrink-0" />
                        Buy Notes Now — ₹{note.priceInr}
                      </button>
                    </div>
                  </div>
                </article>
                );
              })}
              </div>

              {notes.length > INITIAL_NOTES_COUNT && (
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  {visibleNotesCount < notes.length ? (
                    <button
                      type="button"
                      onClick={() =>
                        setVisibleNotesCount((c) =>
                          Math.min(notes.length, c + NOTES_LOAD_STEP)
                        )
                      }
                      className="bg-navy hover:bg-[#0d2846] text-white font-bold text-[13px] px-5 py-2.5 rounded-lg cursor-pointer transition-colors shadow-sm"
                    >
                      See More Notes ({notes.length - visibleNotesCount} more) →
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setVisibleNotesCount(INITIAL_NOTES_COUNT)}
                      className="bg-white hover:bg-[#eaf4fb] border border-[#cfe1f0] text-navy font-bold text-[13px] px-5 py-2.5 rounded-lg cursor-pointer transition-colors shadow-xs"
                    >
                      Show Less Notes
                    </button>
                  )}
                  <span className="text-[12px] font-bold text-medmuted">
                    Showing {Math.min(visibleNotesCount, notes.length)} of{" "}
                    {notes.length} notes
                  </span>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* COURSES WE SUPPORT */}
      <section id="courses" className="py-14 md:py-16">
        <div className="wrap grid grid-cols-1 md:grid-cols-2 items-center gap-10">
          <div>
            <span className="text-[10px] tracking-[2px] text-medblue font-bold uppercase">
              STUDY PATHWAYS
            </span>
            <h2 className="text-[30px] md:text-[34px] font-bold text-navy my-2.5">
              Courses we <span className="text-medpink">support</span>
            </h2>
            <p className="text-medmuted leading-[1.7] text-[14px] mb-3">
              Browse structured learning material designed for nursing degree,
              diploma, and competitive recruitment exams.
            </p>
            <a
              href="#notes"
              className="text-medblue font-bold text-[13px] hover:underline"
            >
              Browse available notes →
            </a>
          </div>

          <div className="flex gap-2.5 flex-wrap">
            {courseDropdownOptions.map((course) => {
              const matchedCourse = findAnyCourseDefinition(course);
              if (matchedCourse) {
                return (
                  <Link
                    key={course}
                    to={`/courses/${matchedCourse.id}`}
                    className="px-4 py-3 border border-[#dce9f3] hover:border-medblue rounded-[9px] bg-[#f8fbfe] hover:bg-[#eaf4fb] text-[12px] font-bold text-[#244d70] transition-colors"
                  >
                    {course}
                  </Link>
                );
              }
              return (
                <a
                  key={course}
                  href="#course-finder"
                  onClick={() =>
                    updateFilterParams({
                      course,
                      semester: "All",
                      subject: "All",
                    })
                  }
                  className="px-4 py-3 border border-[#dce9f3] hover:border-medblue rounded-[9px] bg-[#f8fbfe] hover:bg-[#eaf4fb] text-[12px] font-bold text-[#244d70] transition-colors"
                >
                  {course}
                </a>
              );
            })}
            {EXAM_SEO_ROUTES.map((exam) => (
              <Link
                key={exam.slug}
                to={`/exams/${exam.slug}`}
                className="px-3.5 py-2.5 border border-[#b9ece3] hover:border-[#0f766e] rounded-[9px] bg-[#f0fdfa] hover:bg-[#defaf3] text-[11.5px] font-bold text-[#0f5c56] transition-colors"
              >
                {exam.name} Notes
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* AWARDS & STAGE GALLERY */}
      <section id="gallery" className="py-14 md:py-16 bg-[#fbfdff]">
        <div className="wrap">
          <div className="text-center mx-auto mb-9 max-w-[650px]">
            <span className="text-[10px] tracking-[2px] text-medblue font-bold uppercase">
              HONOURS, AWARDS &amp; STAGE MOMENTS
            </span>
            <h2 className="text-[30px] md:text-[34px] font-bold text-navy my-2.5">
              Awards &amp; <span className="text-medpink">Stage Gallery</span>
            </h2>
            <p className="text-medmuted leading-[1.7] text-[14px]">
              Conference recognitions, academic felicitation ceremonies, and
              stage moments of Sneha Dixit.
            </p>
          </div>

          <div className="gallery-grid">
            {GALLERY_ITEMS.slice(0, visibleGalleryCount).map((item, idx) => (
              <figure
                key={`${item.src}-${idx}`}
                onClick={() => setActiveGalleryPhoto(item)}
                className="cursor-pointer"
                title="Click to view full photo"
              >
                <img
                  src={item.src}
                  alt={item.alt}
                  loading="lazy"
                  style={{ objectPosition: item.objectPosition || "50% 25%" }}
                />
                <figcaption>{item.caption}</figcaption>
              </figure>
            ))}
          </div>

          {GALLERY_ITEMS.length > INITIAL_GALLERY_COUNT && (
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              {visibleGalleryCount < GALLERY_ITEMS.length ? (
                <button
                  type="button"
                  onClick={() =>
                    setVisibleGalleryCount((count) =>
                      Math.min(count + 1, GALLERY_ITEMS.length)
                    )
                  }
                  className="bg-navy hover:bg-[#0d2846] text-white font-bold text-[13px] px-5 py-2.5 rounded-lg cursor-pointer transition-colors shadow-sm"
                >
                  Next Photo ({GALLERY_ITEMS.length - visibleGalleryCount} more) →
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setVisibleGalleryCount(INITIAL_GALLERY_COUNT)}
                  className="border border-[#cfe1f0] bg-white hover:bg-[#eaf4fb] text-navy font-bold text-[12.5px] px-4 py-2 rounded-lg cursor-pointer transition-colors"
                >
                  Show Fewer Photos
                </button>
              )}
              <span className="text-[12px] font-bold text-medmuted">
                Showing {Math.min(visibleGalleryCount, GALLERY_ITEMS.length)} of{" "}
                {GALLERY_ITEMS.length} photos
              </span>
            </div>
          )}
        </div>
      </section>

      {/* ABOUT PREVIEW */}
      <section id="about" className="py-14 md:py-16">
        <div className="wrap grid grid-cols-1 md:grid-cols-[160px_1fr] gap-6 md:gap-9 items-center max-w-[900px] mx-auto">
          <div className="w-[120px] h-[120px] md:w-[150px] md:h-[150px] rounded-[30px] bg-[#fff2c7] grid place-items-center overflow-hidden">
            <img
              src="/assets/sneha-youtube-logo.jpg"
              alt="Sneha e-Medical Classes logo"
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <div className="mb-1.5">
              <div className="text-[16px] sm:text-[18px] font-extrabold text-navy leading-tight">
                SNEHA DIXIT
              </div>
              <div className="text-[10.5px] sm:text-[11px] tracking-[1.4px] text-medpink font-bold uppercase mt-0.5">
                ASSISTANT PROFESSOR, EDUCATOR &amp; FOUNDER
              </div>
            </div>
            <h2 className="text-[26px] md:text-[31px] font-bold text-navy my-1.5">
              Helping students learn with{" "}
              <span className="text-medpink">clarity.</span>
            </h2>
            <p className="text-medmuted text-[14px] leading-[1.7] mb-3">
              Hi, I&apos;m <b>Sneha Dixit</b>, welcoming you to{" "}
              <b>Sneha e-Medical Classes</b>. I am dedicated to providing
              abundant medical and nursing study materials—explaining complex
              medical and nursing concepts in the simplest form, paired with
              structured PDF notes for B.Sc. Nursing, GNM, and entrance exams.
            </p>
            <div className="flex flex-wrap gap-2 mb-3.5">
              {SOCIAL_LINKS.map((item) => (
                <a
                  key={item.id}
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1.5 rounded-full border transition-colors ${item.pillClass}`}
                >
                  <SocialIcon id={item.id} className="w-3.5 h-3.5 shrink-0" />
                  {item.label} ↗
                </a>
              ))}
            </div>
            <Link
              to="/about"
              className="text-medblue font-bold text-[13px] hover:underline"
            >
              Read more about our mission →
            </Link>
          </div>
        </div>
      </section>

      {/* TRUST & FAQ SECTION */}
      <section id="faq" className="py-14 md:py-16 bg-medpale">
        <div className="wrap">
          <div className="text-center mx-auto mb-9 max-w-[660px]">
            <span className="text-[10px] tracking-[2px] text-medblue font-bold uppercase">
              SAFE &amp; INSTANT DELIVERY
            </span>
            <h2 className="text-[28px] md:text-[34px] font-bold text-navy my-2">
              Trust &amp; <span className="text-medpink">FAQ</span>
            </h2>
            <p className="text-medmuted text-[14px] leading-[1.7]">
              Everything you need to know about instant UPI checkout, private
              PDF links, and re-downloads.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {FAQS.map((item) => (
              <div
                key={item.q}
                className="bg-white border border-[#e0eaf2] rounded-[13px] p-5 shadow-[0_6px_18px_#173d5b08]"
              >
                <h3 className="text-[15px] font-bold text-navy flex items-start gap-2 mb-2">
                  <HelpCircle className="w-4 h-4 text-medblue shrink-0 mt-0.5" />
                  {item.q}
                </h3>
                <p className="text-[13px] text-medmuted leading-[1.6]">
                  {item.a}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-6 bg-white border border-[#dce9f5] rounded-[13px] p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#e5f7ee] text-medgreen flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-navy text-[14px]">
                  Already purchased a PDF earlier?
                </div>
                <div className="text-[12px] text-medmuted">
                  Recover your download link anytime using your Order ID &amp;
                  Email or Phone.
                </div>
              </div>
            </div>
            <Link
              to="/recover"
              className="bg-navy text-white font-bold text-[12px] px-4 py-2.5 rounded-lg whitespace-nowrap hover:bg-[#0d2846] transition-colors"
            >
              Go to Order Recovery →
            </Link>
          </div>
        </div>
      </section>

      {/* CONTACT SECTION */}
      <section className="py-12 bg-white" id="contact">
        <div className="wrap">
          <div className="bg-medpale border border-[#e0ebf3] rounded-[15px] p-6 md:p-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-5">
            <div>
              <span className="text-[10px] tracking-[2px] text-medblue font-bold uppercase">
                WE ARE HERE TO HELP
              </span>
              <h2 className="text-[24px] md:text-[27px] font-bold text-navy my-2">
                Need help choosing or downloading your notes?
              </h2>
              <p className="text-[13px] text-medmuted max-w-[600px]">
                Reach our student support desk for order recovery, syllabus
                guidance, or technical download help.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/contact"
                className="bg-medgreen hover:bg-[#126f40] text-white font-bold text-[13px] px-5 py-3.5 rounded-lg transition-colors"
              >
                Contact Student Support →
              </Link>
              <Link
                to="/recover"
                className="bg-white border border-[#cfe1f0] text-navy font-bold text-[13px] px-5 py-3.5 rounded-lg hover:bg-[#eaf4fb] transition-colors"
              >
                Find My Order
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* NOTE DETAILS MODAL */}
      <NoteDetailsModal
        note={detailsNote}
        onClose={() => setDetailsNote(null)}
        onPreviewSample={(noteToSample) => {
          setDetailsNote(null);
          setSampleNote(noteToSample);
        }}
        onBuy={(noteToBuy) => {
          setDetailsNote(null);
          setSelectedNote(noteToBuy);
        }}
      />

      {/* VIEW-ONLY SAMPLE PREVIEW MODAL */}
      <SamplePreviewModal
        note={sampleNote}
        onClose={() => setSampleNote(null)}
        onBuy={(noteToBuy) => {
          setSampleNote(null);
          setSelectedNote(noteToBuy);
        }}
      />

      {/* GUEST CHECKOUT MODAL */}
      <CheckoutModal
        note={recoveredCheckout?.note || selectedNote}
        initialPaidResult={recoveredCheckout?.paidResult || null}
        onClose={() => {
          setRecoveredCheckout(null);
          setSelectedNote(null);
        }}
      />

      {/* WELCOME / TUTORIAL NOTICE POPUP */}
      <WelcomeNoticeModal
        suppress={Boolean(
          recoveredCheckout ||
            selectedNote ||
            detailsNote ||
            sampleNote ||
            getPendingOrder()
        )}
      />

      {/* FULL PHOTO LIGHTBOX MODAL */}
      {activeGalleryPhoto && (
        <div
          className="fixed inset-0 z-50 bg-[#041427]/85 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveGalleryPhoto(null);
          }}
        >
          <div className="relative max-w-[820px] w-full bg-white rounded-2xl overflow-hidden shadow-2xl border border-[#c7e0f7]">
            <button
              type="button"
              onClick={() => setActiveGalleryPhoto(null)}
              aria-label="Close photo view"
              className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-navy/85 hover:bg-navy text-white flex items-center justify-center cursor-pointer shadow-md"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="bg-[#081c30] flex items-center justify-center max-h-[76dvh]">
              <img
                src={activeGalleryPhoto.src}
                alt={activeGalleryPhoto.alt}
                className="max-h-[76dvh] w-auto object-contain"
              />
            </div>
            <div className="px-4 py-3 bg-white text-center text-[13.5px] font-bold text-navy border-t border-[#e5eff8]">
              {activeGalleryPhoto.caption}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
