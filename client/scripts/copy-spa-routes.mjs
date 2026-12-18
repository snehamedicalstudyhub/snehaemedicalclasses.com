import fs from "fs";
import path from "path";
import { EXAM_SEO_ROUTES, getAllSeoLandingRoutes } from "../src/utils/seoRoutes.js";

const distDir = path.resolve(process.cwd(), "dist");
const indexHtmlPath = path.join(distDir, "index.html");

const DEFAULT_BASE_URL = "https://www.snehaemedicalclasses.com";
const envSite = String(process.env.SITE_URL || "").trim();
const envClientList = String(process.env.CLIENT_URL || "")
  .split(",")
  .map((s) => s.trim().replace(/\/+$/, ""))
  .filter((u) => /^https?:\/\//i.test(u));
const customDomain = envClientList.find(
  (u) => !u.includes("vercel.app") && !u.includes("localhost")
);
const BASE_URL = (
  /^https?:\/\//i.test(envSite)
    ? envSite.replace(/\/+$/, "")
    : customDomain || envClientList[0] || DEFAULT_BASE_URL
).replace(/\/+$/, "");

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const staticUtilityRoutes = {
  note: {
    title: "Nursing PDF Notes Download | Sneha e-Medical Classes",
    description:
      "Preview free 2-page sample and download exam-ready Nursing PDF notes instantly via Razorpay UPI at Sneha e-Medical Classes.",
    keywords: "Nursing PDF notes download, Sneha e-Medical Classes",
    robots: "index, follow",
    h1: "Nursing PDF Notes Download",
    subtitle: "Preview free 2-page samples and read instantly via UPI.",
  },
  recover: {
    title: "Find My Order & Re-Download PDFs | Sneha e-Medical Classes",
    description:
      "Recover your purchased nursing PDF notes using your Order ID or checkout Email and Phone number.",
    keywords: "Recover nursing notes order, Sneha e-Medical Classes",
    robots: "index, follow",
    h1: "Recover & Read Purchased Nursing Notes",
    subtitle: "Enter your Order ID and Email or Phone number to open your notes.",
  },
  admin: {
    title: "Admin Dashboard | Sneha e-Medical Classes",
    description: "Private owner dashboard for managing nursing PDF notes and orders.",
    keywords: "Admin Dashboard",
    robots: "noindex, nofollow",
    h1: "Admin Dashboard",
    subtitle: "Private dashboard.",
  },
  about: {
    title: "About Us | Sneha e-Medical Classes – Nursing Notes Hub",
    description:
      "Learn about Sneha e-Medical Classes and our mission to help B.Sc. Nursing, GNM, ANM, and NORCET students study smart.",
    keywords: "About Sneha e-Medical Classes, Sneha Dixit nursing educator",
    robots: "index, follow",
    h1: "About Sneha e-Medical Classes",
    subtitle: "Founded by Sneha Dixit – Assistant Professor, Educator & Founder.",
  },
  contact: {
    title: "Contact Us | Sneha e-Medical Classes – Nursing Notes Hub",
    description:
      "Contact Sneha e-Medical Classes student support for nursing PDF notes, order recovery, or download help.",
    keywords: "Contact Sneha e-Medical Classes, student support",
    robots: "index, follow",
    h1: "Contact Sneha e-Medical Classes",
    subtitle: "Email snehaemedicalclasses@gmail.com or WhatsApp +91 8299385628.",
  },
  "privacy-policy": {
    title: "Privacy Policy | Sneha e-Medical Classes – Nursing Notes Hub",
    description:
      "Read the Privacy Policy for Sneha e-Medical Classes – Nursing Notes Hub.",
    keywords: "Privacy Policy Sneha e-Medical Classes",
    robots: "index, follow",
    h1: "Privacy Policy",
    subtitle: "Sneha e-Medical Classes – Nursing Notes Hub.",
  },
  terms: {
    title: "Terms & Conditions | Sneha e-Medical Classes – Nursing Notes Hub",
    description:
      "Read the Terms & Conditions for purchasing digital nursing PDF notes from Sneha e-Medical Classes.",
    keywords: "Terms and Conditions Sneha e-Medical Classes",
    robots: "index, follow",
    h1: "Terms & Conditions",
    subtitle: "Sneha e-Medical Classes – Nursing Notes Hub.",
  },
  "refund-policy": {
    title: "Refund & Cancellation Policy | Sneha e-Medical Classes – Nursing Notes Hub",
    description:
      "Read the Refund & Cancellation Policy for instant digital PDF notes at Sneha e-Medical Classes.",
    keywords: "Refund Policy Sneha e-Medical Classes",
    robots: "index, follow",
    h1: "Refund & Cancellation Policy",
    subtitle: "Sneha e-Medical Classes – Nursing Notes Hub.",
  },
};

const seoLandingRoutes = getAllSeoLandingRoutes();
const allRoutes = [
  ...seoLandingRoutes,
  ...Object.entries(staticUtilityRoutes).map(([routePath, meta]) => ({
    path: routePath,
    ...meta,
    terms: [],
    subjects: [],
  })),
];

if (!fs.existsSync(indexHtmlPath)) {
  throw new Error("dist/index.html not found after Vite build.");
}

let baseHtml = fs.readFileSync(indexHtmlPath, "utf8");
if (BASE_URL !== DEFAULT_BASE_URL) {
  baseHtml = baseHtml.split(DEFAULT_BASE_URL).join(BASE_URL);
  fs.writeFileSync(indexHtmlPath, baseHtml);
}

function buildFallbackRootHtml(entry) {
  const pillLinkStyle =
    "display:inline-block;padding:6px 12px;border-radius:999px;background:#eef6ff;border:1px solid #c7e0f7;color:#0c2d57;text-decoration:none;font-size:13px;font-weight:600;margin:4px 4px 0 0;";

  const subjectsHtml =
    Array.isArray(entry.subjects) && entry.subjects.length
      ? `<h2 style="font-size:16px;color:#0c2d57;margin:18px 0 8px;">Subjects &amp; Topics Covered</h2><div style="display:flex;flex-wrap:wrap;">${entry.subjects
          .map((s) => `<span style="display:inline-block;padding:5px 10px;border-radius:8px;background:#f8fbff;border:1px solid #dce9f5;color:#244d70;font-size:12.5px;margin:3px 4px 0 0;">${escapeHtml(s)}</span>`)
          .join("")}</div>`
      : "";

  const termsHtml =
    Array.isArray(entry.terms) && entry.terms.length
      ? `<p style="font-size:13.5px;color:#355370;margin:8px 0;"><strong>Structure:</strong> ${entry.terms.map(escapeHtml).join(" · ")}</p>`
      : "";

  const examLinksHtml =
    entry.courseId === "competitive-exams"
      ? `<h2 style="font-size:16px;color:#0c2d57;margin:18px 0 8px;">Competitive Nursing Officer Exams</h2><div>${EXAM_SEO_ROUTES.map(
          (ex) =>
            `<a style="${pillLinkStyle}" href="${escapeHtml(BASE_URL)}/exams/${escapeHtml(ex.slug)}">${escapeHtml(ex.fullTitle)} (${escapeHtml(ex.name)}) Notes</a>`
        ).join("")}</div>`
      : "";

  return `<main style="max-width:860px;margin:24px auto;padding:24px;border-radius:16px;background:#ffffff;border:1px solid #dce9f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#12365b;line-height:1.5;">
    <nav aria-label="Breadcrumb" style="font-size:12.5px;color:#4b6b88;margin-bottom:10px;"><a style="color:#0c2d57;text-decoration:none;font-weight:600;" href="${escapeHtml(BASE_URL)}/">Sneha e-Medical Classes</a> &rsaquo; <span>${escapeHtml(entry.h1 || entry.title)}</span></nav>
    <h1 style="font-size:24px;font-weight:800;color:#0c2d57;margin:0 0 8px;">${escapeHtml(entry.h1 || entry.title)}</h1>
    ${entry.subtitle ? `<p style="font-size:14px;font-weight:600;color:#1e5794;margin:0 0 10px;">${escapeHtml(entry.subtitle)}</p>` : ""}
    <p style="font-size:14px;color:#355370;margin:0 0 12px;">${escapeHtml(entry.description)}</p>
    ${termsHtml}
    ${subjectsHtml}
    ${examLinksHtml}
    <p style="margin-top:16px;"><a style="display:inline-block;padding:10px 18px;border-radius:10px;background:#0c2d57;color:#ffd75e;text-decoration:none;font-weight:700;font-size:13.5px;" href="${escapeHtml(BASE_URL)}/#notes">Browse &amp; Buy All Nursing PDF Notes</a></p>
  </main>`;
}

for (const entry of allRoutes) {
  const canonicalUrl = `${BASE_URL}/${entry.path}`;
  const safeTitle = escapeHtml(entry.title);
  const safeDesc = escapeHtml(entry.description);
  const safeKeywords = escapeHtml(entry.keywords || "Nursing PDF notes, Sneha e-Medical Classes");
  const safeUrl = escapeHtml(canonicalUrl);
  const safeRobots = escapeHtml(entry.robots || "index, follow");
  const rootHtml = buildFallbackRootHtml(entry);

  let routeHtml = baseHtml
    .replace(/<title>[\s\S]*?<\/title>/, () => `<title>${safeTitle}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[\s\S]*?"\s*\/>/,
      () => `<meta name="description" content="${safeDesc}" />`
    )
    .replace(
      /<meta\s+name="keywords"\s+content="[\s\S]*?"\s*\/>/,
      () => `<meta name="keywords" content="${safeKeywords}" />`
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[\s\S]*?"\s*\/>/,
      () => `<meta property="og:title" content="${safeTitle}" />`
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[\s\S]*?"\s*\/>/,
      () => `<meta property="og:description" content="${safeDesc}" />`
    )
    .replace(
      /<meta\s+property="og:url"\s+content="[\s\S]*?"\s*\/>/,
      () => `<meta property="og:url" content="${safeUrl}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"\s+content="[\s\S]*?"\s*\/>/,
      () => `<meta name="twitter:title" content="${safeTitle}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"\s+content="[\s\S]*?"\s*\/>/,
      () => `<meta name="twitter:description" content="${safeDesc}" />`
    )
    .replace(
      /<link\s+rel="canonical"\s+href="[\s\S]*?"\s*\/>/,
      () => `<link rel="canonical" href="${safeUrl}" />\n    <meta name="robots" content="${safeRobots}" />`
    )
    .replace(
      /<!--ssr-root-->[\s\S]*?<!--\/ssr-root-->/,
      () => `<!--ssr-root-->${rootHtml}<!--/ssr-root-->`
    );

  const dirPath = path.join(distDir, entry.path);
  fs.mkdirSync(dirPath, { recursive: true });
  fs.writeFileSync(path.join(dirPath, "index.html"), routeHtml);
  fs.writeFileSync(path.join(distDir, `${entry.path}.html`), routeHtml);
}

const homePillStyle =
  "display:inline-block;padding:6px 12px;border-radius:999px;background:#eef6ff;border:1px solid #c7e0f7;color:#0c2d57;text-decoration:none;font-size:12.5px;font-weight:600;margin:4px 4px 0 0;";

const homeCoursesHtml = [
  { id: "anm", name: "ANM Nursing PDF Notes (Year 1 & Year 2)" },
  { id: "gnm", name: "GNM Nursing PDF Notes (Year 1, Year 2 & Year 3)" },
  { id: "bsc-nursing", name: "B.Sc. Nursing PDF Notes (Semester 1 to 7 INC Syllabus)" },
  { id: "pbbsc-nursing", name: "P.B.B.Sc. Nursing PDF Notes (Year 1 & Year 2)" },
  { id: "msc-nursing", name: "M.Sc. Nursing PDF Notes (Advanced Nursing Practice & 5 Specialities)" },
  { id: "phd-nursing", name: "Ph.D. Nursing PDF Notes (Research Methodology, Ethics & Coursework)" },
  { id: "competitive-exams", name: "Competitive Nursing Officer Exam PDF Notes" },
]
  .map(
    (c) =>
      `<a style="${homePillStyle}" href="${escapeHtml(BASE_URL)}/courses/${escapeHtml(c.id)}">${escapeHtml(c.name)}</a>`
  )
  .join("");

const homeExamsHtml = EXAM_SEO_ROUTES.map(
  (ex) =>
    `<a style="${homePillStyle}background:#f0fdfa;border-color:#99f6e4;color:#0f5c56;" href="${escapeHtml(BASE_URL)}/exams/${escapeHtml(ex.slug)}">${escapeHtml(ex.fullTitle)} (${escapeHtml(ex.name)}) PDF Notes</a>`
).join("");

const homeFallbackRoot = `<main style="max-width:860px;margin:24px auto;padding:24px;border-radius:16px;background:#ffffff;border:1px solid #dce9f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#12365b;line-height:1.5;">
  <h1 style="font-size:26px;font-weight:800;color:#0c2d57;margin:0 0 8px;">Sneha e-Medical Classes – Nursing Notes Hub</h1>
  <p style="font-size:14px;color:#355370;margin:0 0 14px;">Download exam-oriented nursing PDF notes for ANM, GNM, B.Sc. Nursing, P.B.B.Sc. Nursing, M.Sc. Nursing, Ph.D. Nursing, and AIIMS NORCET, UPUMS, RML, KGMU, SGPGI, DSSSB, RRB, GMCH, ESIC, CHO &amp; Army Nursing exams. Preview free 2-page samples and read instantly via Razorpay UPI.</p>
  <h2 style="font-size:16px;color:#0c2d57;margin:14px 0 6px;">Nursing Courses</h2>
  <div>${homeCoursesHtml}</div>
  <h2 style="font-size:16px;color:#0c2d57;margin:16px 0 6px;">Competitive Nursing Exams</h2>
  <div>${homeExamsHtml}</div>
  <p style="font-size:12.5px;color:#4b6b88;margin:16px 0 0;">Founded by Sneha Dixit – Assistant Professor, Educator &amp; Founder. Contact: snehaemedicalclasses@gmail.com | +91 8299385628.</p>
</main>`;

const enrichedHomeHtml = baseHtml.replace(
  /<!--ssr-root-->[\s\S]*?<!--\/ssr-root-->/,
  () => `<!--ssr-root-->${homeFallbackRoot}<!--/ssr-root-->`
);
fs.writeFileSync(indexHtmlPath, enrichedHomeHtml);

console.log(
  `Generated SEO-tailored static SPA entry pages for ${allRoutes.length} routes (base: ${BASE_URL}).`
);
