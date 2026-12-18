import {
  COMPETITIVE_EXAM_COURSE,
  NURSING_COURSES,
} from "./nursingCurriculum.js";

export function slugifySeo(text) {
  return String(text || "")
    .toLowerCase()
    .trim()
    .replace(/&/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const ROMAN_TO_ARABIC = {
  I: "1",
  II: "2",
  III: "3",
  IV: "4",
  V: "5",
  VI: "6",
  VII: "7",
  VIII: "8",
};

function termToRouteSlug(termName) {
  const clean = String(termName || "").trim();
  const semMatch = clean.match(/^Semester\s+([IVX]+|\d+)$/i);
  if (semMatch) {
    const token = semMatch[1].toUpperCase();
    return `semester-${ROMAN_TO_ARABIC[token] || token.toLowerCase()}`;
  }
  return slugifySeo(clean);
}

function getTermKeywords(courseName, termName, subjects) {
  const clean = String(termName || "").trim();
  const semMatch = clean.match(/^Semester\s+([IVX]+|\d+)$/i);
  const yearMatch = clean.match(/^Year\s+(\d+)$/i);
  const extra = [];
  if (semMatch) {
    const roman = semMatch[1].toUpperCase();
    const num = ROMAN_TO_ARABIC[roman] || roman;
    extra.push(
      `${courseName} Semester ${num} notes PDF download`,
      `${courseName} Sem ${num} notes PDF`,
      `${courseName} ${num}th semester notes`,
      `${courseName} Semester ${roman} syllabus notes`
    );
    if (num === "1") extra.push(`${courseName} 1st semester notes PDF`);
    if (num === "2") extra.push(`${courseName} 2nd semester notes PDF`);
    if (num === "3") extra.push(`${courseName} 3rd semester notes PDF`);
  } else if (yearMatch) {
    const num = yearMatch[1];
    extra.push(
      `${courseName} Year ${num} notes PDF download`,
      `${courseName} ${num === "1" ? "1st" : num === "2" ? "2nd" : `${num}rd`} year notes PDF`
    );
  }
  return [
    `${courseName} ${clean} PDF notes`,
    ...extra,
    ...subjects.slice(0, 5),
    "Sneha e-Medical Classes",
  ].join(", ");
}

export const EXAM_SEO_ROUTES = [
  {
    slug: "norcet",
    name: "NORCET",
    fullTitle: "AIIMS NORCET Nursing Officer",
    keywords:
      "NORCET notes PDF download, AIIMS NORCET nursing officer notes, NORCET syllabus PDF notes, Sneha e-Medical Classes",
  },
  {
    slug: "rml",
    name: "RML",
    fullTitle: "RML (Dr. RMLIMS) Nursing Officer",
    keywords:
      "RML notes download, RML nursing officer notes PDF, Dr Ram Manohar Lohia Hospital staff nurse notes, Sneha e-Medical Classes",
  },
  {
    slug: "upums",
    name: "UPUMS",
    fullTitle: "UPUMS Saifai Nursing Officer",
    keywords:
      "UPUMS notes PDF download, UPUMS Saifai nursing officer notes, UPUMS staff nurse PDF notes, Sneha e-Medical Classes",
  },
  {
    slug: "kgmu",
    name: "KGMU",
    fullTitle: "KGMU Lucknow Nursing Officer",
    keywords:
      "KGMU notes PDF download, KGMU Lucknow nursing officer notes, KGMU staff nurse exam PDF, Sneha e-Medical Classes",
  },
  {
    slug: "sgpgi",
    name: "SGPGI",
    fullTitle: "SGPGI Lucknow Nursing Officer",
    keywords:
      "SGPGI notes PDF download, SGPGI nursing officer notes, SGPGI Lucknow staff nurse PDF, Sneha e-Medical Classes",
  },
  {
    slug: "dsssb",
    name: "DSSSB",
    fullTitle: "DSSSB Nursing Officer & Staff Nurse",
    keywords:
      "DSSSB nursing notes PDF download, DSSSB staff nurse notes, Delhi nursing officer exam PDF, Sneha e-Medical Classes",
  },
  {
    slug: "rrb",
    name: "RRB",
    fullTitle: "RRB Staff Nurse / Railway Nursing Superintendent",
    keywords:
      "RRB staff nurse notes PDF download, Railway nursing superintendent PDF notes, RRB nursing exam notes, Sneha e-Medical Classes",
  },
  {
    slug: "gmch",
    name: "GMCH",
    fullTitle: "GMCH Chandigarh Staff Nurse",
    keywords:
      "GMCH nursing notes PDF download, GMCH Chandigarh staff nurse PDF notes, GMCH nursing exam notes, Sneha e-Medical Classes",
  },
  {
    slug: "esic",
    name: "ESIC",
    fullTitle: "ESIC Nursing Officer & Staff Nurse",
    keywords:
      "ESIC nursing officer notes PDF download, ESIC staff nurse exam PDF notes, ESIC nursing notes, Sneha e-Medical Classes",
  },
  {
    slug: "cho",
    name: "CHO",
    fullTitle: "CHO (Community Health Officer)",
    keywords:
      "CHO notes PDF download, Community Health Officer exam notes, NHM CHO nursing PDF notes, Sneha e-Medical Classes",
  },
  {
    slug: "army-nursing",
    name: "Army Nursing",
    fullTitle: "Army Nursing / MNS (Military Nursing Service)",
    keywords:
      "Army Nursing notes PDF download, MNS Military Nursing Service notes PDF, Army Nursing Officer PDF, Sneha e-Medical Classes",
  },
];

const COURSE_SEO_META = {
  anm: {
    title:
      "ANM Nursing PDF Notes Download (Year 1 & Year 2) | Community Health Nursing, Midwifery",
    description:
      "Download ANM Year 1 & Year 2 PDF notes: Community Health Nursing, Health Promotion, Primary Health Care Nursing, Child Health Nursing, Midwifery, and Health Centre Management.",
    keywords:
      "ANM notes PDF download, ANM Year 1 notes, ANM Year 2 notes, ANM Community Health Nursing PDF, ANM Midwifery notes, Sneha e-Medical Classes",
  },
  gnm: {
    title:
      "GNM Nursing PDF Notes Download (Year 1, 2 & 3) | Sneha e-Medical Classes",
    description:
      "Download GNM Nursing PDF notes: Bio-sciences, Behavioural Sciences, Nursing Foundations, Medical-Surgical Nursing, Mental Health, Child Health, OBG, and Community Health Nursing.",
    keywords:
      "GNM notes PDF download, GNM 1st year notes, GNM 2nd year notes, GNM 3rd year notes, Medical Surgical Nursing GNM PDF, Sneha e-Medical Classes",
  },
  "bsc-nursing": {
    title:
      "B.Sc. Nursing PDF Notes Download (Semester 1 to 7 INC Syllabus) | Sneha e-Medical Classes",
    description:
      "Download B.Sc. Nursing Semester I to VII PDF notes as per INC 2020 syllabus: Anatomy, Physiology, Nursing Foundations, Pharmacology, Pathology, Genetics, Adult Health, Child Health, Mental Health & OBG.",
    keywords:
      "B.Sc Nursing notes PDF download, BSc nursing notes PDF, B.Sc Nursing 1st semester anatomy physiology notes, INC syllabus nursing PDF, Sneha e-Medical Classes",
  },
  "pbbsc-nursing": {
    title:
      "P.B.B.Sc. Nursing PDF Notes Download (Year 1 & Year 2) | Sneha e-Medical Classes",
    description:
      "Download Post Basic B.Sc. Nursing PDF notes for Year 1 & Year 2: Nursing Foundation, Nutrition, Biochemistry, Psychology, Microbiology, Maternal, Child Health & Medical-Surgical Nursing.",
    keywords:
      "P.B.B.Sc Nursing notes PDF download, Post Basic BSc Nursing PDF notes, PBBSc nursing Year 1 Year 2 notes, Sneha e-Medical Classes",
  },
  "msc-nursing": {
    title:
      "M.Sc. Nursing PDF Notes Download & 5 Speciality Courses | Sneha e-Medical Classes",
    description:
      "Download M.Sc. Nursing Year 1 & Year 2 PDF notes: Advanced Nursing Practice (Advance Nursing Practise), Nursing Education, Research & Statistics, Nursing Management, and 5 Speciality Courses.",
    keywords:
      "M.Sc Nursing notes PDF download, MSc nursing advance nursing practice notes PDF, Advanced Nursing Practice notes, MSc nursing speciality courses PDF, Sneha e-Medical Classes",
  },
  "phd-nursing": {
    title:
      "Ph.D. Nursing PDF Notes Download | Research Methodology, Ethics & Coursework",
    description:
      "Download Ph.D. Nursing PDF notes covering Research Methodology, Research Ethics and Publication, and Coursework (Quantitative Method and Computer Applications).",
    keywords:
      "Ph.D Nursing notes PDF download, PhD nursing coursework notes PDF, Quantitative Method and Computer Applications nursing PDF, Research Methodology nursing PDF",
  },
  "competitive-exams": {
    title:
      "NORCET, UPUMS, RML, DSSSB, RRB, KGMU, SGPGI & GMCH Nursing Exam PDF Notes",
    description:
      "Download Competitive Nursing Officer Exam PDF notes for NORCET, UPUMS, RML, DSSSB, RRB, KGMU, SGPGI & GMCH covering all 15 Nursing subjects plus English, Maths, Reasoning & GK.",
    keywords:
      "NORCET notes PDF download, RML notes download, UPUMS nursing notes, KGMU nursing officer PDF, SGPGI DSSSB RRB nursing PDF notes",
  },
};

function getSubjectKeywords(courseName, subjectName) {
  const lower = subjectName.toLowerCase();
  const extra = [];
  if (lower.includes("advanced nursing practice")) {
    extra.push("advance nursing practice", "advance nursing practise");
  }
  if (lower.includes("child health")) {
    extra.push("pediatric nursing", "paediatric nursing");
  }
  if (lower.includes("obg") || lower.includes("midwifery")) {
    extra.push("obstetrics and gynecology nursing", "midwifery OBG");
  }
  if (lower.includes("community health")) {
    extra.push("CHN nursing notes");
  }
  if (lower.includes("medical surgical") || lower.includes("medical-surgical") || lower.includes("adult health")) {
    extra.push("MSN medical surgical nursing");
  }
  return [
    `${courseName} ${subjectName} notes PDF download`,
    `${subjectName} nursing PDF notes`,
    ...extra,
    "Sneha e-Medical Classes",
  ].join(", ");
}

export function getAllSeoLandingRoutes() {
  const routes = [];
  const allCourses = [...NURSING_COURSES, COMPETITIVE_EXAM_COURSE];

  for (const course of allCourses) {
    const meta = COURSE_SEO_META[course.id] || {
      title: `${course.name} PDF Notes Download | Sneha e-Medical Classes`,
      description: `Download ${course.name} nursing PDF notes with free 2-page samples and instant UPI access.`,
      keywords: `${course.name} nursing PDF notes, Sneha e-Medical Classes`,
    };
    const allSubjects = [...new Set(course.terms.flatMap((t) => t.subjects))];
    const termLabels = course.terms.map((t) => t.name);

    routes.push({
      path: `courses/${course.id}`,
      courseId: course.id,
      courseName: course.name,
      semesterName: "All",
      subjectName: "All",
      title: meta.title,
      description: meta.description,
      keywords: meta.keywords,
      robots: "index, follow",
      h1: `${course.name} PDF Notes Download`,
      subtitle: course.fullName || course.examsLabel || course.displayTitle || "",
      terms: termLabels,
      subjects: allSubjects,
    });

    // Dedicated Ph.D. Coursework landing page plus all unique subjects across courses
    const seenSubjectSlugs = new Set();
    for (const term of course.terms) {
      if (course.id === "phd-nursing" && slugifySeo(term.name) === "coursework") {
        seenSubjectSlugs.add("coursework");
        routes.push({
          path: "courses/phd-nursing/coursework",
          courseId: course.id,
          courseName: course.name,
          semesterName: term.name,
          subjectName: term.subjects[0] || "Quantitative Method and Computer Applications",
          title:
            "Ph.D. Nursing Coursework PDF Notes Download | Quantitative Method & Computer Applications",
          description:
            "Download Ph.D. Nursing Coursework PDF notes covering Quantitative Method and Computer Applications. Preview free 2-page sample and read instantly at Sneha e-Medical Classes.",
          keywords:
            "Ph.D Nursing coursework notes PDF download, PhD nursing coursework Quantitative Method and Computer Applications PDF, Sneha e-Medical Classes",
          robots: "index, follow",
          h1: "Ph.D. Nursing Coursework PDF Notes Download",
          subtitle: "Quantitative Method and Computer Applications",
          terms: [term.name],
          subjects: term.subjects,
        });
      }

      if (
        !term.isDirectSubject &&
        !(course.id === "phd-nursing" && slugifySeo(term.name) === "coursework")
      ) {
        const termSlug =
          course.id === "competitive-exams"
            ? `${slugifySeo(term.name)}-subjects`
            : termToRouteSlug(term.name);
        if (termSlug && !seenSubjectSlugs.has(termSlug)) {
          seenSubjectSlugs.add(termSlug);
          const examPrefix =
            course.id === "competitive-exams"
              ? "NORCET, UPUMS, RML, KGMU & SGPGI "
              : `${course.name} `;
          const subjListPreview = term.subjects.slice(0, 6).join(", ");
          routes.push({
            path: `courses/${course.id}/${termSlug}`,
            courseId: course.id,
            courseName: course.name,
            semesterName: term.name,
            subjectName: "All",
            title: `${examPrefix}${term.name} PDF Notes Download | Sneha e-Medical Classes`,
            description: `Download ${examPrefix}${term.name} nursing PDF notes covering ${subjListPreview}${term.subjects.length > 6 ? " & more" : ""}. Preview free 2-page samples and read instantly via UPI.`,
            keywords: getTermKeywords(course.name, term.name, term.subjects),
            robots: "index, follow",
            h1: `${examPrefix}${term.name} PDF Notes Download`,
            subtitle: `${course.fullName || course.examsLabel || course.name} · ${term.subjects.length} Subjects`,
            terms: [term.name],
            subjects: term.subjects,
          });
        }
      }

      for (const subject of term.subjects) {
        const subjectSlug = slugifySeo(subject);
        if (!subjectSlug || seenSubjectSlugs.has(subjectSlug)) continue;
        seenSubjectSlugs.add(subjectSlug);

        const examPrefix =
          course.id === "competitive-exams"
            ? "NORCET, UPUMS, RML, KGMU, SGPGI "
            : `${course.name} `;

        routes.push({
          path: `courses/${course.id}/${subjectSlug}`,
          courseId: course.id,
          courseName: course.name,
          semesterName: "All",
          subjectName: subject,
          title: `${examPrefix}${subject} PDF Notes Download | Sneha e-Medical Classes`,
          description: `Download ${examPrefix}${subject} exam-oriented nursing PDF notes (${term.name}). Preview free 2-page sample and read instantly via Razorpay UPI.`,
          keywords: getSubjectKeywords(course.name, subject),
          robots: "index, follow",
          h1: `${examPrefix}${subject} PDF Notes Download`,
          subtitle: `${course.name} · ${term.name}`,
          terms: [term.name],
          subjects: [subject],
        });
      }
    }
  }

  const examSubjects = COMPETITIVE_EXAM_COURSE.terms.flatMap((t) => t.subjects);
  for (const exam of EXAM_SEO_ROUTES) {
    routes.push({
      path: `exams/${exam.slug}`,
      courseId: COMPETITIVE_EXAM_COURSE.id,
      courseName: COMPETITIVE_EXAM_COURSE.name,
      semesterName: "All",
      subjectName: "All",
      examSlug: exam.slug,
      examName: exam.name,
      examFullTitle: exam.fullTitle,
      title: `${exam.name} Nursing Notes PDF Download | ${exam.fullTitle} Exam PDFs`,
      description: `Download ${exam.fullTitle} (${exam.name}) exam-focused nursing PDF notes covering all 15 Nursing subjects (MSN, Child Health, OBG, CHN, Pharmacology) & Non-Nursing subjects.`,
      keywords: exam.keywords,
      robots: "index, follow",
      h1: `${exam.fullTitle} (${exam.name}) Notes PDF Download`,
      subtitle: "Complete Nursing & Non-Nursing Competitive Exam PDF Syllabus",
      terms: COMPETITIVE_EXAM_COURSE.terms.map((t) => t.name),
      subjects: examSubjects,
    });
  }

  return routes;
}

const SEO_ROUTE_MAP = new Map(
  getAllSeoLandingRoutes().map((r) => [r.path.toLowerCase(), r])
);

export function resolveSeoLandingRoute({ courseSlug, subjectSlug, examSlug }) {
  if (examSlug) {
    return SEO_ROUTE_MAP.get(`exams/${String(examSlug).trim().toLowerCase()}`) || null;
  }
  if (courseSlug && subjectSlug) {
    return (
      SEO_ROUTE_MAP.get(
        `courses/${String(courseSlug).trim().toLowerCase()}/${String(subjectSlug)
          .trim()
          .toLowerCase()}`
      ) || null
    );
  }
  if (courseSlug) {
    return (
      SEO_ROUTE_MAP.get(`courses/${String(courseSlug).trim().toLowerCase()}`) ||
      null
    );
  }
  return null;
}
