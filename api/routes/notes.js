const express = require("express");
const Note = require("../models/Note");
const { createPresignedSampleViewUrl } = require("../config/b2");
const { createRateLimiter } = require("../middleware/rateLimit");

const router = express.Router();
const notesSearchLimiter = createRateLimiter({ windowMs: 60_000, max: 60 });
const samplePreviewLimiter = createRateLimiter({ windowMs: 60_000, max: 30 });

const VALID_NOTE_TYPES = new Set(["topic", "unit", "subject", "semester", "course"]);

function escapeRegex(input) {
  return String(input).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const ROMAN_DIGIT_PAIRS = [
  ["I", "1"],
  ["II", "2"],
  ["III", "3"],
  ["IV", "4"],
  ["V", "5"],
  ["VI", "6"],
  ["VII", "7"],
  ["VIII", "8"],
];

const SEARCH_ALIAS_GROUPS = [
  ["obg", "obstetrics", "gynecology", "gynaecology", "midwifery"],
  ["msn", "medical surgical", "medical-surgical", "adult health"],
  ["chn", "community health"],
  ["fon", "fundamental of nursing", "nursing foundation", "nursing foundations"],
  ["peds", "pediatric", "paediatric", "child health"],
  ["psych", "mental health", "psychiatric", "psychology"],
  ["pharma", "pharmacology"],
  ["micro", "microbiology"],
  ["anat", "anatomy"],
  ["physio", "physiology"],
  ["advance", "advanced"],
  ["practise", "practice"],
  ["gk", "g.k", "general knowledge"],
  [
    "competitive",
    "norcet",
    "upums",
    "rml",
    "dsssb",
    "rrb",
    "kgmu",
    "sgpgi",
    "gmch",
    "esic",
    "cho",
  ],
];

function buildCourseRegex(courseInput) {
  const clean = courseInput.trim().slice(0, 100);
  const lower = clean.toLowerCase().replace(/[.\s]/g, "");
  if (lower === "bscnursing") {
    return /^b\.?\s*sc\.?\s*nursing(?:\s*·|$)/i;
  }
  if (lower === "pbbbscnursing" || lower === "pbbscnursing") {
    return /^p\.?\s*b\.?\s*b\.?\s*sc\.?\s*nursing(?:\s*·|$)/i;
  }
  if (lower === "mscnursing") {
    return /^m\.?\s*sc\.?\s*nursing(?:\s*·|$)/i;
  }
  if (lower === "phdnursing") {
    return /^ph\.?\s*d\.?\s*nursing(?:\s*·|$)/i;
  }
  if (
    lower === "competitiveexams" ||
    lower === "competitiveexam" ||
    lower === "competitiveexampdf"
  ) {
    return /^(?:competitive\s*exams?(?:\s*pdf)?|norcet|upums|rml|dsssb|rrb|kgmu|sgpgi|gmch|esic|cho|army\s*nursing)(?:\s*(?:·|[/,&-])|$)/i;
  }
  return new RegExp(`^${escapeRegex(clean)}(?:\\s*·|$)`, "i");
}

function buildSemesterClauses(semesterInput) {
  const clean = semesterInput.trim().slice(0, 100);
  const exactSemNameRegex = new RegExp(`^${escapeRegex(clean)}$`, "i");
  const boundSemOrExamRegex = new RegExp(
    `(?:^|·\\s*)${escapeRegex(clean)}$`,
    "i"
  );
  const clauses = [
    { semesterName: exactSemNameRegex },
    { semesterOrExam: boundSemOrExamRegex },
  ];

  if (/^non[-\s]*nursing$/i.test(clean)) {
    clauses.push(
      { semesterName: /^non[-\s]*nursing$/i },
      { semesterOrExam: /(?:^|·\s*)non[-\s]*nursing$/i }
    );
  }

  const semMatch = clean.match(/^(?:semester|sem)\s+([ivx]+|\d+)$/i);
  const yearMatch = clean.match(/^year\s+([ivx]+|\d+)$/i);
  const numToken = (semMatch?.[1] || yearMatch?.[1] || clean).toUpperCase();

  const pair = ROMAN_DIGIT_PAIRS.find(
    ([roman, digit]) => roman === numToken || digit === numToken
  );

  if (pair) {
    const [roman, digit] = pair;
    const prefix = yearMatch ? "year" : "(?:semester|sem)";
    const altSemNameRegex = new RegExp(
      `^(?:${prefix}\\s*(?:${roman}|${digit})|${digit})$`,
      "i"
    );
    const altSemOrExamRegex = new RegExp(
      `(?:^|·\\s*)(?:${prefix}\\s*(?:${roman}|${digit})|${digit})$`,
      "i"
    );
    clauses.push(
      { semesterName: altSemNameRegex },
      { semesterOrExam: altSemOrExamRegex }
    );
  }

  return clauses;
}

function buildSubjectFilterClauses(subjectInput) {
  const cleanRaw = subjectInput.trim().slice(0, 120);
  const lower = cleanRaw.toLowerCase();

  if (lower === "obg" || lower === "obstetrics & gynecology (obg)") {
    const obgRegex = /(?:^|\b)(?:obg|obstetrics\s*&?\s*gyn(?:aecology|ecology))(?=$|[^A-Za-z0-9])/i;
    return [{ subject: obgRegex }, { title: obgRegex }];
  }

  if (lower === "gk" || lower === "g.k" || lower === "g.k.") {
    const gkRegex = /(?:^|\b)(?:g\.?\s*k\.?|general\s+knowledge)(?=$|[^A-Za-z0-9])/i;
    return [{ subject: gkRegex }, { title: gkRegex }];
  }

  if (/^fundamentals?\s+of\s+nursing$/i.test(cleanRaw)) {
    const fonRegex = /(?:^|\b)fundamentals?\s+of\s+nursing(?=$|[^A-Za-z0-9])/i;
    return [{ subject: fonRegex }, { title: fonRegex }];
  }

  const cleanSubj = escapeRegex(cleanRaw);
  const exactSubjRegex = new RegExp(`^${cleanSubj}$`, "i");
  const boundedTitleRegex = new RegExp(
    `(?:^|\\b)${cleanSubj}(?=$|[^A-Za-z0-9])`,
    "i"
  );
  return [{ subject: exactSubjRegex }, { title: boundedTitleRegex }];
}

function buildSearchTokenClause(token) {
  const lower = token.toLowerCase();
  const patterns = [escapeRegex(token)];

  // Expand semester/year shorthand tokens like "sem3" -> matches "Semester III" or "Semester 3"
  const semCompact = lower.match(/^(?:sem|semester)(\d+|[ivx]+)$/i);
  if (semCompact) {
    const numToken = semCompact[1].toUpperCase();
    const pair = ROMAN_DIGIT_PAIRS.find(([r, d]) => r === numToken || d === numToken);
    if (pair) {
      patterns.push(`(?:semester|sem)\\s*(?:${pair[0]}|${pair[1]})`);
    }
  } else {
    const pair = ROMAN_DIGIT_PAIRS.find(([, d]) => d === lower);
    if (pair) {
      patterns.push(`(?:semester|sem|year)\\s*(?:${pair[0]}|${pair[1]})`);
    }
  }

  for (const group of SEARCH_ALIAS_GROUPS) {
    if (group.includes(lower)) {
      for (const alias of group) {
        patterns.push(escapeRegex(alias));
      }
    }
  }

  const tokenRegex = new RegExp([...new Set(patterns)].join("|"), "i");
  return {
    $or: [
      { title: tokenRegex },
      { noteType: tokenRegex },
      { courseName: tokenRegex },
      { semesterName: tokenRegex },
      { semesterOrExam: tokenRegex },
      { subject: tokenRegex },
      { unitName: tokenRegex },
      { topicName: tokenRegex },
      { description: tokenRegex },
    ],
  };
}

/**
 * GET /api/notes
 * List active nursing notes with filters:
 * ?noteType=, ?course=, ?semester=, ?subject=, ?sort=, and smart ?search=
 * Strictly excludes private Backblaze B2 object keys.
 */
router.get("/", notesSearchLimiter, async (req, res, next) => {
  try {
    const { noteType, course, semester, subject, search, sort } = req.query;
    const andClauses = [{ isActive: true }];

    if (noteType && typeof noteType === "string") {
      const cleanType = noteType.trim().toLowerCase();
      if (VALID_NOTE_TYPES.has(cleanType)) {
        andClauses.push({ noteType: cleanType });
      }
    }

    if (course && typeof course === "string" && course.trim() && course.trim().toLowerCase() !== "all") {
      const courseRegex = buildCourseRegex(course);
      andClauses.push({
        $or: [{ courseName: courseRegex }, { semesterOrExam: courseRegex }],
      });
    }

    if (semester && typeof semester === "string" && semester.trim() && semester.trim().toLowerCase() !== "all") {
      andClauses.push({
        $or: buildSemesterClauses(semester),
      });
    }

    if (subject && typeof subject === "string" && subject.trim() && subject.trim().toLowerCase() !== "all") {
      andClauses.push({
        $or: buildSubjectFilterClauses(subject),
      });
    }

    if (search && typeof search === "string" && search.trim()) {
      const normalizedSearch = search
        .trim()
        .slice(0, 150)
        .replace(/\b(sem|semester|year)\s+(\d+|[ivx]+)\b/gi, "$1$2");

      const tokens = normalizedSearch
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 8);

      for (const token of tokens) {
        andClauses.push(buildSearchTokenClause(token));
      }
    }

    const sortSpec =
      sort === "price_asc"
        ? { priceInr: 1, createdAt: -1 }
        : sort === "price_desc"
          ? { priceInr: -1, createdAt: -1 }
          : { createdAt: -1 };

    const isUnfiltered = andClauses.length === 1;
    const filter = isUnfiltered ? andClauses[0] : { $and: andClauses };

    const [notes, allActiveMeta] = await Promise.all([
      Note.find(filter)
        .select("-b2FileKey -sampleB2Key -__v")
        .sort(sortSpec)
        .lean(),
      isUnfiltered
        ? Promise.resolve(null)
        : Note.find({ isActive: true })
            .select("courseName semesterName subject noteType -_id")
            .lean(),
    ]);

    const facetSource = allActiveMeta || notes;

    const courses = [
      ...new Set(
        facetSource
          .map((n) => String(n.courseName || "").trim())
          .filter(Boolean)
      ),
    ].sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" }));

    const semesters = [
      ...new Set(
        facetSource
          .map((n) => String(n.semesterName || "").trim())
          .filter(Boolean)
      ),
    ].sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" }));

    const subjects = [
      ...new Set(
        facetSource
          .map((n) => String(n.subject || "").trim())
          .filter(Boolean)
      ),
    ].sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" }));

    const countsByType = { topic: 0, unit: 0, subject: 0, semester: 0, course: 0 };
    for (const item of facetSource) {
      const t = String(item.noteType || "").toLowerCase();
      if (Object.prototype.hasOwnProperty.call(countsByType, t)) {
        countsByType[t] += 1;
      }
    }

    res.set("Cache-Control", "public, s-maxage=60, stale-while-revalidate=300");
    res.json({ notes, facets: { courses, semesters, subjects, countsByType } });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/notes/:slug/sample
 * Serves the 2-page free sample preview PDF via a 15-minute inline B2 presigned URL.
 */
router.get("/:slug/sample", samplePreviewLimiter, async (req, res, next) => {
  try {
    const slug = String(req.params.slug || "").trim().toLowerCase().slice(0, 160);
    if (!slug) {
      return res.status(400).json({ error: "Invalid sample slug." });
    }
    const note = await Note.findOne({ slug, isActive: true }).select("+sampleB2Key");
    if (!note) {
      return res.status(404).json({ error: "Sample preview not found." });
    }

    const wantsJson = req.query.mode === "json";

    if (note.sampleB2Key) {
      const signedUrl = await createPresignedSampleViewUrl(note.sampleB2Key, note.slug);
      if (wantsJson) {
        res.set("Cache-Control", "no-store");
        return res.json({ url: signedUrl, title: note.title });
      }
      return res.redirect(302, signedUrl);
    }

    if (
      note.samplePdfUrl &&
      !note.samplePdfUrl.startsWith("/api/notes/") &&
      /^https:\/\//i.test(note.samplePdfUrl)
    ) {
      if (wantsJson) {
        res.set("Cache-Control", "no-store");
        return res.json({ url: note.samplePdfUrl, title: note.title });
      }
      return res.redirect(302, note.samplePdfUrl);
    }

    return res.status(404).json({ error: "No free sample PDF uploaded for this note." });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/notes/:slug
 * Fetch a single active note by slug (plus related notes) for dedicated SEO note pages.
 */
router.get("/:slug", notesSearchLimiter, async (req, res, next) => {
  try {
    const slug = String(req.params.slug || "").trim().toLowerCase().slice(0, 160);
    if (!slug) {
      return res.status(400).json({ error: "Invalid note slug." });
    }

    const note = await Note.findOne({ slug, isActive: true })
      .select("-b2FileKey -sampleB2Key -__v")
      .lean();

    if (!note) {
      return res.status(404).json({ error: "Note not found." });
    }

    const relatedOr = [];
    if (note.subject) relatedOr.push({ subject: note.subject });
    if (note.courseName) relatedOr.push({ courseName: note.courseName });

    const relatedNotes =
      relatedOr.length > 0
        ? await Note.find({
            isActive: true,
            _id: { $ne: note._id },
            $or: relatedOr,
          })
            .select("-b2FileKey -sampleB2Key -__v")
            .sort({ createdAt: -1 })
            .limit(4)
            .lean()
        : [];

    res.set("Cache-Control", "public, s-maxage=120, stale-while-revalidate=300");
    return res.json({ note, relatedNotes });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
