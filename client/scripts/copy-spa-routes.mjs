import fs from "fs";
import path from "path";
import { EXAM_SEO_ROUTES, getAllSeoLandingRoutes, slugifySeo } from "../src/utils/seoRoutes.js";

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
    description: "Private owner dashboard for managing nursing PDF notes.",
    keywords: "Admin Dashboard",
    robots: "noindex, nofollow",
    h1: "Admin Dashboard",
    subtitle: "Private dashboard.",
  },
  adminmanagenotes: {
    title: "Manage Notes Admin | Sneha e-Medical Classes",
    description: "Private owner dashboard for uploading and managing nursing PDF notes.",
    keywords: "Admin Notes",
    robots: "noindex, nofollow",
    h1: "Manage Nursing Notes",
    subtitle: "Private notes management dashboard.",
  },
  adminorders: {
    title: "Orders & Revenue | Sneha e-Medical Classes",
    description: "Private owner dashboard for viewing paid orders, unpaid checkouts, and revenue.",
    keywords: "Admin Orders Revenue",
    robots: "noindex, nofollow",
    h1: "Orders & Revenue",
    subtitle: "Private orders and revenue dashboard.",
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

function buildFallbackFooterHtml() {
  const fLink = "color:#b9d9f7;text-decoration:none;margin-right:14px;";
  return `<footer style="background:#092f61;color:#e5f3ff;padding:18px 20px;margin-top:24px;font-size:12px;">
    <div style="max-width:860px;margin:0 auto;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;">
      <nav aria-label="Legal and support links">
        <a style="${fLink}" href="${escapeHtml(BASE_URL)}/about">About Us</a>
        <a style="${fLink}" href="${escapeHtml(BASE_URL)}/contact">Contact Us</a>
        <a style="${fLink}" href="${escapeHtml(BASE_URL)}/recover">Find My Order</a>
        <a style="${fLink}" href="${escapeHtml(BASE_URL)}/privacy-policy">Privacy Policy</a>
        <a style="${fLink}" href="${escapeHtml(BASE_URL)}/terms">Terms &amp; Conditions</a>
        <a style="${fLink}" href="${escapeHtml(BASE_URL)}/refund-policy">Refund Policy</a>
      </nav>
      <span style="color:#b9d9f7;">© 2026 Sneha e-Medical Classes</span>
    </div>
  </footer>`;
}

function buildFallbackRootHtml(entry) {
  const pillLinkStyle =
    "display:inline-block;padding:5px 11px;border-radius:999px;background:#eef6ff;border:1px solid #c7e0f7;color:#0c2d57;text-decoration:none;font-size:12px;font-weight:600;margin:4px 4px 0 0;";

  const isCourseHub =
    entry.courseId && entry.semesterName === "All" && entry.subjectName === "All";

  const subjectsHtml =
    Array.isArray(entry.subjects) && entry.subjects.length
      ? `<h2 style="font-size:14px;color:#0c2d57;margin:16px 0 6px;">Subjects &amp; Topics Covered</h2><div style="display:flex;flex-wrap:wrap;">${entry.subjects
          .map((s) =>
            isCourseHub
              ? `<a style="${pillLinkStyle}" href="${escapeHtml(BASE_URL)}/courses/${escapeHtml(entry.courseId)}/${escapeHtml(slugifySeo(s))}">${escapeHtml(s)}</a>`
              : `<span style="display:inline-block;padding:4px 9px;border-radius:8px;background:#f8fbff;border:1px solid #dce9f5;color:#244d70;font-size:12px;margin:3px 4px 0 0;">${escapeHtml(s)}</span>`
          )
          .join("")}</div>`
      : "";

  const termsHtml =
    Array.isArray(entry.terms) && entry.terms.length
      ? `<p style="font-size:13px;color:#355370;margin:8px 0;"><strong>Structure:</strong> ${entry.terms.map(escapeHtml).join(" · ")}</p>`
      : "";

  const examLinksHtml =
    entry.courseId === "competitive-exams"
      ? `<h2 style="font-size:14px;color:#0c2d57;margin:16px 0 6px;">Competitive Nursing Officer Exams</h2><div>${EXAM_SEO_ROUTES.map(
          (ex) =>
            `<a style="${pillLinkStyle}" href="${escapeHtml(BASE_URL)}/exams/${escapeHtml(ex.slug)}">${escapeHtml(ex.name)} Notes</a>`
        ).join("")}</div>`
      : "";

  return `<div style="min-height:100vh;background:#f4f9ff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#12365b;display:flex;flex-direction:column;">
    <div style="background:#0c2d57;color:#ffffff;padding:14px 20px;border-bottom:3px solid #f59e0b;">
      <div style="max-width:860px;margin:0 auto;display:flex;align-items:center;justify-content:space-between;gap:12px;">
        <div>
          <div style="font-size:16px;font-weight:800;letter-spacing:-0.2px;">Sneha E Medical Classes</div>
          <div style="font-size:10px;letter-spacing:1.6px;color:#ffd75e;font-weight:700;text-transform:uppercase;">NURSING NOTES HUB</div>
        </div>
        <span style="font-size:11.5px;font-weight:700;color:#d9eeff;">Official Nursing PDF Store</span>
      </div>
    </div>
    <main style="max-width:860px;width:100%;margin:20px auto;padding:22px;border-radius:16px;background:#ffffff;border:1px solid #dce9f5;box-shadow:0 6px 20px rgba(12,45,87,0.06);line-height:1.5;flex:1;">
      <nav aria-label="Breadcrumb" style="font-size:12px;color:#4b6b88;margin-bottom:8px;"><a style="color:#0c2d57;text-decoration:none;font-weight:600;" href="${escapeHtml(BASE_URL)}/">Home</a> &rsaquo; <span>${escapeHtml(entry.h1 || entry.title)}</span></nav>
      <h1 style="font-size:22px;font-weight:800;color:#0c2d57;margin:0 0 6px;">${escapeHtml(entry.h1 || entry.title)}</h1>
      ${entry.subtitle ? `<p style="font-size:13.5px;font-weight:600;color:#1e5794;margin:0 0 8px;">${escapeHtml(entry.subtitle)}</p>` : ""}
      <p style="font-size:13.5px;color:#355370;margin:0 0 10px;">${escapeHtml(entry.description)}</p>
      ${termsHtml}
      ${subjectsHtml}
      ${examLinksHtml}
      <p style="margin-top:16px;"><a style="display:inline-block;padding:10px 18px;border-radius:10px;background:#0c2d57;color:#ffd75e;text-decoration:none;font-weight:700;font-size:13px;" href="${escapeHtml(BASE_URL)}/#notes">Browse &amp; Buy All Nursing PDF Notes</a></p>
    </main>
    ${buildFallbackFooterHtml()}
  </div>`;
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
  "display:inline-block;padding:6px 12px;border-radius:999px;background:#eef6ff;border:1px solid #c7e0f7;color:#0c2d57;text-decoration:none;font-size:12px;font-weight:700;margin:4px 4px 0 0;";

const homeCoursesHtml = [
  { id: "anm", name: "ANM Notes" },
  { id: "gnm", name: "GNM Notes" },
  { id: "bsc-nursing", name: "B.Sc. Nursing Notes" },
  { id: "pbbsc-nursing", name: "P.B.B.Sc. Nursing Notes" },
  { id: "msc-nursing", name: "M.Sc. Nursing Notes" },
  { id: "phd-nursing", name: "Ph.D. Nursing Notes" },
  { id: "competitive-exams", name: "Competitive Exam PDFs" },
]
  .map(
    (c) =>
      `<a style="${homePillStyle}" href="${escapeHtml(BASE_URL)}/courses/${escapeHtml(c.id)}">${escapeHtml(c.name)}</a>`
  )
  .join("");

const homeExamsHtml = EXAM_SEO_ROUTES.map(
  (ex) =>
    `<a style="${homePillStyle}background:#f0fdfa;border-color:#99f6e4;color:#0f5c56;" href="${escapeHtml(BASE_URL)}/exams/${escapeHtml(ex.slug)}">${escapeHtml(ex.name)} Notes</a>`
).join("");

const homeSubjectHighlights = [
  { path: "courses/bsc-nursing/semester-1", label: "B.Sc. Nursing Sem 1 PDFs (From ₹99)" },
  { path: "courses/bsc-nursing/applied-anatomy", label: "Applied Anatomy Notes (₹99)" },
  { path: "courses/bsc-nursing/applied-physiology", label: "Applied Physiology Notes (₹99)" },
  { path: "courses/bsc-nursing/nursing-foundations-i", label: "Nursing Foundations I Notes (₹99)" },
  { path: "courses/msc-nursing/advanced-nursing-practice", label: "M.Sc. Advanced Nursing Practice" },
  { path: "courses/phd-nursing/coursework", label: "Ph.D. Nursing Coursework" },
]
  .map(
    (s) =>
      `<a style="${homePillStyle}background:#ffffff;border-color:#d8e6f3;color:#244d70;" href="${escapeHtml(BASE_URL)}/${escapeHtml(s.path)}">${escapeHtml(s.label)}</a>`
  )
  .join("");

const homeFallbackRoot = `<div style="min-height:100vh;background:#f4f9ff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#12365b;display:flex;flex-direction:column;">
  <div style="background:#0c2d57;color:#ffffff;padding:14px 20px;border-bottom:3px solid #f59e0b;">
    <div style="max-width:860px;margin:0 auto;display:flex;align-items:center;justify-content:space-between;gap:12px;">
      <div>
        <div style="font-size:17px;font-weight:800;">Sneha E Medical Classes</div>
        <div style="font-size:10px;letter-spacing:1.6px;color:#ffd75e;font-weight:700;text-transform:uppercase;">NURSING NOTES HUB</div>
      </div>
      <span style="font-size:11.5px;font-weight:700;color:#d9eeff;">Official Nursing PDF Store</span>
    </div>
  </div>
  <main style="max-width:860px;width:100%;margin:20px auto;padding:24px;border-radius:18px;background:radial-gradient(circle at 12% 35%, #d9efff 0%, #fffdf5 55%, #e7f6ee 100%);border:1px solid #b5d8f6;box-shadow:0 8px 24px rgba(12,45,87,0.08);text-align:center;line-height:1.5;flex:1;">
    <h1 style="font-size:24px;font-weight:800;color:#0c2d57;margin:0 0 6px;">Sneha e-Medical Classes – Nursing Notes Hub</h1>
    <p style="font-size:13px;font-weight:700;font-style:italic;color:#1e5794;margin:0 0 12px;">Learn • Prepare • Excel</p>
    <p style="font-size:13.5px;color:#2b4d6d;max-width:660px;margin:0 auto 14px;">Exam-oriented nursing PDF notes for ANM, GNM, B.Sc. Nursing, P.B.B.Sc. Nursing, M.Sc. Nursing, Ph.D. Nursing, and AIIMS NORCET, UPUMS, RML, KGMU, SGPGI, DSSSB, RRB, GMCH, ESIC, CHO &amp; Army Nursing exams. Topic PDFs ₹9–₹19 · Unit PDFs ₹19–₹39 · Complete Subjects ₹49–₹99 · Full Bundle Semesters.</p>
    <h2 style="font-size:14px;color:#0c2d57;margin:12px 0 4px;">Nursing Courses</h2>
    <div style="margin-bottom:12px;">${homeCoursesHtml}</div>
    <h2 style="font-size:14px;color:#0c2d57;margin:12px 0 4px;">Competitive Nursing Exams</h2>
    <div style="margin-bottom:12px;">${homeExamsHtml}</div>
    <h2 style="font-size:14px;color:#0c2d57;margin:12px 0 4px;">Popular Subject &amp; Semester Notes</h2>
    <div style="margin-bottom:14px;">${homeSubjectHighlights}</div>
    <p style="font-size:12px;color:#4b6b88;margin:12px 0 0;">Sneha Dixit · Assistant Professor, Educator &amp; Founder · snehaemedicalclasses@gmail.com | +91 8299385628</p>
  </main>
  ${buildFallbackFooterHtml()}
</div>`;

const enrichedHomeHtml = baseHtml.replace(
  /<!--ssr-root-->[\s\S]*?<!--\/ssr-root-->/,
  () => `<!--ssr-root-->${homeFallbackRoot}<!--/ssr-root-->`
);
fs.writeFileSync(indexHtmlPath, enrichedHomeHtml);

console.log(
  `Generated SEO-tailored static SPA entry pages for ${allRoutes.length} routes (base: ${BASE_URL}).`
);
