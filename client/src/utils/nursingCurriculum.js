export const NURSING_COURSES = [
  {
    id: "anm",
    name: "ANM",
    fullName: "Auxiliary Nurse & Midwife",
    image: "/assets/courses/anm.jpg",
    structureBadge: "2 Years · Year-Wise",
    accentBar: "bg-[#0284c7]",
    borderClass: "border-[#7dd3fc]",
    badgeClass: "bg-[#e0f2fe] text-[#0369a1] border-[#bae6fd]",
    cardBg: "bg-[#eaf5ff] hover:bg-[#dff0ff]",
    terms: [
      {
        name: "Year 1",
        subjects: [
          "Community Health Nursing",
          "Health Promotion",
          "Primary Health Care Nursing",
          "Child Health Nursing (Foundations)",
        ],
      },
      {
        name: "Year 2",
        subjects: [
          "Midwifery",
          "Health Centre Management",
          "Child Health Nursing (Clinical Practice)",
          "Community Health Nursing (Field Practice)",
        ],
      },
    ],
  },
  {
    id: "gnm",
    name: "GNM",
    fullName: "General Nursing & Midwifery",
    image: "/assets/courses/gnm.jpg",
    structureBadge: "3 Years · Year-Wise",
    accentBar: "bg-[#16a34a]",
    borderClass: "border-[#86efac]",
    badgeClass: "bg-[#dcfce7] text-[#15803d] border-[#bbf7d0]",
    cardBg: "bg-[#ecfdf3] hover:bg-[#dffae9]",
    terms: [
      {
        name: "Year 1",
        subjects: [
          "Bio-sciences",
          "Behavioural Sciences",
          "Nursing Foundations",
          "Community Health Nursing I",
        ],
      },
      {
        name: "Year 2",
        subjects: [
          "Medical-Surgical Nursing I",
          "Medical-Surgical Nursing II",
          "Mental Health Nursing",
          "Child Health Nursing",
        ],
      },
      {
        name: "Year 3",
        subjects: [
          "Midwifery & Gynaecological Nursing",
          "Community Health Nursing II",
          "Nursing Education",
          "Nursing Administration",
          "Nursing Research & Statistics",
          "Professional Trends & Adjustment",
        ],
      },
    ],
  },
  {
    id: "bsc-nursing",
    name: "B.Sc. Nursing",
    fullName: "Bachelor of Science in Nursing",
    image: "/assets/courses/bsc-nursing.jpg",
    structureBadge: "7 Semesters · INC 2020",
    accentBar: "bg-[#db2777]",
    borderClass: "border-[#f9a8d4]",
    badgeClass: "bg-[#fce7f3] text-[#be185d] border-[#fbcfe8]",
    cardBg: "bg-[#fff0f6] hover:bg-[#ffe3ef]",
    terms: [
      {
        name: "Semester I",
        subjects: [
          "Communicative English",
          "Applied Anatomy",
          "Applied Physiology",
          "Applied Sociology",
          "Applied Psychology",
          "Nursing Foundations I",
        ],
      },
      {
        name: "Semester II",
        subjects: [
          "Applied Biochemistry",
          "Applied Nutrition & Dietetics",
          "Nursing Foundations II",
          "Health/Nursing Informatics & Technology",
        ],
      },
      {
        name: "Semester III",
        subjects: [
          "Applied Microbiology & Infection Control",
          "Pharmacology I",
          "Pathology I",
          "Adult Health Nursing I",
        ],
      },
      {
        name: "Semester IV",
        subjects: [
          "Pharmacology II",
          "Pathology",
          "Genetics",
          "Adult Health Nursing II",
          "Professionalism, Values & Ethics",
        ],
      },
      {
        name: "Semester V",
        subjects: [
          "Child Health Nursing I",
          "Mental Health Nursing I",
          "Community Health Nursing I",
          "Nursing Education",
          "Forensic Nursing & Indian Laws",
        ],
      },
      {
        name: "Semester VI",
        subjects: [
          "Child Health Nursing II",
          "Mental Health Nursing II",
          "Nursing Management & Leadership",
          "Midwifery/OBG Nursing I",
        ],
      },
      {
        name: "Semester VII",
        subjects: [
          "Community Health Nursing II",
          "Nursing Research & Statistics",
          "Midwifery/OBG Nursing II",
        ],
      },
    ],
  },
  {
    id: "pbbsc-nursing",
    name: "P.B.B.Sc. Nursing",
    fullName: "Post Basic Bachelor of Science in Nursing",
    image: "/assets/courses/pbbsc-nursing.jpg",
    structureBadge: "2 Years · Year-Wise",
    accentBar: "bg-[#0d9488]",
    borderClass: "border-[#5eead4]",
    badgeClass: "bg-[#ccfbf1] text-[#0f766e] border-[#99f6e4]",
    cardBg: "bg-[#ebfcfa] hover:bg-[#dcf8f4]",
    terms: [
      {
        name: "Year 1",
        subjects: [
          "Nursing Foundation",
          "Nutrition & Dietetics",
          "Biochemistry & Biophysics",
          "Psychology",
          "Microbiology",
          "Maternal Nursing",
          "Child Health Nursing",
          "Medical-Surgical Nursing",
        ],
      },
      {
        name: "Year 2",
        subjects: [
          "Sociology",
          "Community Health Nursing",
          "Mental Health Nursing",
          "Nursing Education",
          "Nursing Administration",
          "Nursing Research & Statistics",
        ],
      },
    ],
  },
  {
    id: "msc-nursing",
    name: "M.Sc. Nursing",
    fullName: "Master of Science in Nursing",
    image: "/assets/courses/msc-nursing.jpg",
    structureBadge: "2 Years · Year-Wise",
    accentBar: "bg-[#d97706]",
    borderClass: "border-[#fcd34d]",
    badgeClass: "bg-[#fef3c7] text-[#b45309] border-[#fde68a]",
    cardBg: "bg-[#fff8eb] hover:bg-[#fef0d6]",
    note: "Select Speciality Courses inside Year 1 or Year 2 to choose among the 5 final specialities (Medical Surgical Nursing, Child Health Nursing, Mental Health Nursing, Community Health Nursing, and OBG).",
    terms: [
      {
        name: "Year 1",
        summaryLabel: "3 Core Subjects + 5 Speciality Courses",
        items: [
          "Advanced Nursing Practice",
          "Nursing Education",
          "Nursing Research & Statistics",
          {
            name: "Speciality Courses",
            subtitle: "Choose from 5 Speciality Subjects",
            children: [
              "Medical Surgical Nursing",
              "Child Health Nursing",
              "Mental Health Nursing",
              "Community Health Nursing",
              "OBG",
            ],
          },
        ],
        subjects: [
          "Advanced Nursing Practice",
          "Nursing Education",
          "Nursing Research & Statistics",
          "Medical Surgical Nursing",
          "Child Health Nursing",
          "Mental Health Nursing",
          "Community Health Nursing",
          "OBG",
        ],
      },
      {
        name: "Year 2",
        summaryLabel: "Nursing Management + 5 Speciality Courses",
        items: [
          "Nursing Management",
          {
            name: "Speciality Courses",
            subtitle: "Choose from 5 Speciality Subjects",
            children: [
              "Medical Surgical Nursing",
              "Child Health Nursing",
              "Mental Health Nursing",
              "Community Health Nursing",
              "OBG",
            ],
          },
        ],
        subjects: [
          "Nursing Management",
          "Medical Surgical Nursing",
          "Child Health Nursing",
          "Mental Health Nursing",
          "Community Health Nursing",
          "OBG",
        ],
      },
    ],
  },
  {
    id: "phd-nursing",
    name: "Ph.D. Nursing",
    fullName: "Doctor of Philosophy in Nursing",
    image: "/assets/courses/phd-nursing.jpg",
    structureBadge: "3 Options · Coursework",
    step2Label: "Subject / Coursework",
    accentBar: "bg-[#7c3aed]",
    borderClass: "border-[#c4b5fd]",
    badgeClass: "bg-[#ede9fe] text-[#6d28d9] border-[#ddd6fe]",
    cardBg: "bg-[#f5f3ff] hover:bg-[#ebe6ff]",
    note: "Select Research Methodology, Research Ethics and Publication, or open Coursework for Quantitative Method and Computer Applications.",
    terms: [
      {
        name: "Research Methodology",
        isDirectSubject: true,
        summaryLabel: "Click to view Research Methodology notes",
        subjects: ["Research Methodology"],
      },
      {
        name: "Research Ethics and Publication",
        isDirectSubject: true,
        summaryLabel: "Click to view Research Ethics & Publication notes",
        subjects: ["Research Ethics and Publication"],
      },
      {
        name: "Coursework",
        summaryLabel: "1 Final Option included",
        subjects: ["Quantitative Method and Computer Applications"],
      },
    ],
  },
];

export const COMPETITIVE_EXAM_COURSE = {
  id: "competitive-exams",
  name: "Competitive Exams",
  displayTitle: "Competitive Exam PDF",
  examsLabel: "NORCET, UPUMS, RML, DSSSB, RRB, KGMU, SGPGI, GMCH & Others",
  structureBadge: "Nursing & Non-Nursing · Exam PDFs",
  accentBar: "bg-[#0f766e]",
  borderClass: "border-[#5eead4]",
  badgeClass: "bg-[#ccfbf1] text-[#0f766e] border-[#99f6e4]",
  cardBg: "bg-[#f0fdfa] hover:bg-[#e1faf5]",
  terms: [
    {
      name: "Nursing",
      subtitle: "15 Nursing Subjects · Clinical, OBG, CHN, MSN, Fundamental & more",
      subjects: [
        "Medical Surgical Nursing",
        "Child Health Nursing",
        "Mental Health Nursing",
        "Obstetrics & Gynecology (OBG)",
        "Community Health Nursing",
        "Fundamental of Nursing",
        "Anatomy & Physiology",
        "Microbiology & Infection Control",
        "Nutrition",
        "Nursing Management",
        "Nursing Education",
        "Psychology",
        "Pharmacology",
        "Nursing Research & Statistics",
        "Forensic Nursing",
      ],
    },
    {
      name: "Non Nursing",
      subtitle: "4 Non-Nursing Subjects · English, Maths, Reasoning, GK",
      subjects: ["English", "Maths", "Reasoning", "GK"],
    },
  ],
};

export function findCurriculumCourse(courseName) {
  if (!courseName || courseName === "All") return null;
  const normalized = String(courseName).trim().toLowerCase().replace(/[.\s]/g, "");
  return (
    NURSING_COURSES.find(
      (c) => c.name.toLowerCase().replace(/[.\s]/g, "") === normalized
    ) || null
  );
}

export function isCompetitiveExamCourse(courseName) {
  if (!courseName || courseName === "All") return false;
  const normalized = String(courseName).trim().toLowerCase().replace(/[.\s]/g, "");
  return (
    normalized === "competitiveexams" ||
    normalized === "competitiveexam" ||
    normalized === "competitiveexampdf"
  );
}

export function findAnyCourseDefinition(courseName) {
  return (
    findCurriculumCourse(courseName) ||
    (isCompetitiveExamCourse(courseName) ? COMPETITIVE_EXAM_COURSE : null)
  );
}

export function findCurriculumTerm(courseObj, termName) {
  if (!courseObj || !termName || termName === "All") return null;
  const lower = String(termName).trim().toLowerCase();
  return (
    courseObj.terms.find((t) => t.name.toLowerCase() === lower) || null
  );
}

export function getSubjectsForSelection(courseName, termName) {
  if (!courseName || courseName === "All") {
    const allSubjects = [
      ...NURSING_COURSES.flatMap((c) => c.terms.flatMap((t) => t.subjects)),
      ...COMPETITIVE_EXAM_COURSE.terms.flatMap((t) => t.subjects),
    ];
    return [...new Set(allSubjects)];
  }
  const courseDef = findAnyCourseDefinition(courseName);
  if (!courseDef) return [];
  if (termName && termName !== "All") {
    const termDef = findCurriculumTerm(courseDef, termName);
    return termDef ? [...new Set(termDef.subjects)] : [];
  }
  return [...new Set(courseDef.terms.flatMap((t) => t.subjects))];
}

export function searchCurriculumShortcuts(query, limit = 5) {
  const clean = String(query || "").trim().toLowerCase();
  if (clean.length < 2) return [];

  const tokens = clean.split(/\s+/).filter(Boolean);
  const results = [];

  for (const branch of COMPETITIVE_EXAM_COURSE.terms) {
    for (const subj of branch.subjects) {
      const hay = `${COMPETITIVE_EXAM_COURSE.name} ${COMPETITIVE_EXAM_COURSE.examsLabel} ${branch.name} ${subj}`.toLowerCase();
      if (tokens.every((tok) => hay.includes(tok))) {
        results.push({
          key: `comp-${branch.name}-${subj}`,
          badge: `Competitive · ${branch.name}`,
          subject: subj,
          course: COMPETITIVE_EXAM_COURSE.name,
          semester: "All",
        });
      }
    }
  }

  for (const course of NURSING_COURSES) {
    for (const term of course.terms) {
      for (const subj of term.subjects) {
        const hay = `${course.name} ${course.fullName} ${term.name} ${subj}`.toLowerCase();
        if (tokens.every((tok) => hay.includes(tok))) {
          results.push({
            key: `${course.id}-${term.name}-${subj}`,
            badge: term.isDirectSubject
              ? course.name
              : `${course.name} · ${term.name}`,
            subject: subj,
            course: course.name,
            semester: term.isDirectSubject ? "All" : term.name,
          });
        }
      }
    }
  }

  return results.slice(0, limit);
}
