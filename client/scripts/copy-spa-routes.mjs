import fs from "fs";
import path from "path";

const distDir = path.resolve(process.cwd(), "dist");
const indexHtmlPath = path.join(distDir, "index.html");

const DEFAULT_BASE_URL = "https://sneha-nursing-notes-hub.vercel.app";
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

const routeMeta = {
  note: {
    title: "Nursing PDF Notes Download | Sneha e-Medical Classes",
    description:
      "Preview free 2-page sample and download exam-ready Nursing PDF notes instantly via Razorpay UPI at Sneha e-Medical Classes.",
    robots: "index, follow",
  },
  "courses/anm": {
    title:
      "ANM Nursing PDF Notes Download (Year 1 & Year 2) | Community Health Nursing, Midwifery",
    description:
      "Download ANM Year 1 & Year 2 PDF notes: Community Health Nursing, Health Promotion, Primary Health Care Nursing, Child Health Nursing, Midwifery, and Health Centre Management.",
    robots: "index, follow",
  },
  "courses/gnm": {
    title:
      "GNM Nursing PDF Notes Download (Year 1, 2 & 3) | Sneha e-Medical Classes",
    description:
      "Download GNM Nursing PDF notes: Bio-sciences, Behavioural Sciences, Nursing Foundations, Medical-Surgical Nursing, Mental Health, Child Health, OBG, and Community Health Nursing.",
    robots: "index, follow",
  },
  "courses/bsc-nursing": {
    title:
      "B.Sc. Nursing PDF Notes Download (Semester 1 to 7 INC Syllabus) | Sneha e-Medical Classes",
    description:
      "Download B.Sc. Nursing Semester I to VII PDF notes as per INC 2020 syllabus: Anatomy, Physiology, Nursing Foundations, Pharmacology, Pathology, Adult Health, Child Health, Mental Health & OBG.",
    robots: "index, follow",
  },
  "courses/pbbsc-nursing": {
    title:
      "P.B.B.Sc. Nursing PDF Notes Download (Year 1 & Year 2) | Sneha e-Medical Classes",
    description:
      "Download Post Basic B.Sc. Nursing PDF notes for Year 1 & Year 2: Nursing Foundation, Nutrition, Biochemistry, Psychology, Microbiology, Maternal, Child Health & Medical-Surgical Nursing.",
    robots: "index, follow",
  },
  "courses/msc-nursing": {
    title:
      "M.Sc. Nursing PDF Notes Download & 5 Speciality Courses | Sneha e-Medical Classes",
    description:
      "Download M.Sc. Nursing Year 1 & Year 2 PDF notes: Advanced Nursing Practice, Nursing Education, Research & Statistics, Nursing Management, and Speciality Courses (MSN, Child Health, Mental Health, CHN, OBG).",
    robots: "index, follow",
  },
  "courses/phd-nursing": {
    title:
      "Ph.D. Nursing PDF Notes Download | Research Methodology, Ethics & Coursework",
    description:
      "Download Ph.D. Nursing PDF notes covering Research Methodology, Research Ethics and Publication, and Coursework (Quantitative Method and Computer Applications).",
    robots: "index, follow",
  },
  "courses/competitive-exams": {
    title:
      "NORCET, UPUMS, RML, DSSSB, RRB, KGMU, SGPGI & GMCH Nursing Exam PDF Notes",
    description:
      "Download Competitive Nursing Officer Exam PDF notes for NORCET, UPUMS, RML, DSSSB, RRB, KGMU, SGPGI & GMCH covering all 15 Nursing subjects plus English, Maths, Reasoning & GK.",
    robots: "index, follow",
  },
  recover: {
    title: "Find My Order & Re-Download PDFs | Sneha e-Medical Classes",
    description:
      "Recover your purchased nursing PDF notes using your Order ID or checkout Email and Phone number.",
    robots: "index, follow",
  },
  admin: {
    title: "Admin Dashboard | Sneha e-Medical Classes",
    description: "Private owner dashboard for managing nursing PDF notes and orders.",
    robots: "noindex, nofollow",
  },
  about: {
    title: "About Us | Sneha e-Medical Classes – Nursing Notes Hub",
    description:
      "Learn about Sneha e-Medical Classes and our mission to help B.Sc. Nursing, GNM, ANM, and NORCET students study smart.",
    robots: "index, follow",
  },
  contact: {
    title: "Contact Us | Sneha e-Medical Classes – Nursing Notes Hub",
    description:
      "Contact Sneha e-Medical Classes student support for nursing PDF notes, order recovery, or download help.",
    robots: "index, follow",
  },
  "privacy-policy": {
    title: "Privacy Policy | Sneha e-Medical Classes – Nursing Notes Hub",
    description:
      "Read the Privacy Policy for Sneha e-Medical Classes – Nursing Notes Hub.",
    robots: "index, follow",
  },
  terms: {
    title: "Terms & Conditions | Sneha e-Medical Classes – Nursing Notes Hub",
    description:
      "Read the Terms & Conditions for purchasing digital nursing PDF notes from Sneha e-Medical Classes.",
    robots: "index, follow",
  },
  "refund-policy": {
    title: "Refund & Cancellation Policy | Sneha e-Medical Classes – Nursing Notes Hub",
    description:
      "Read the Refund & Cancellation Policy for instant digital PDF notes at Sneha e-Medical Classes.",
    robots: "index, follow",
  },
};

if (!fs.existsSync(indexHtmlPath)) {
  throw new Error("dist/index.html not found after Vite build.");
}

let baseHtml = fs.readFileSync(indexHtmlPath, "utf8");
if (BASE_URL !== DEFAULT_BASE_URL) {
  baseHtml = baseHtml.split(DEFAULT_BASE_URL).join(BASE_URL);
  fs.writeFileSync(indexHtmlPath, baseHtml);
}

for (const [route, meta] of Object.entries(routeMeta)) {
  const canonicalUrl = `${BASE_URL}/${route}`;
  let routeHtml = baseHtml
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${meta.title}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[\s\S]*?"\s*\/>/,
      `<meta name="description" content="${meta.description}" />`
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[\s\S]*?"\s*\/>/,
      `<meta property="og:title" content="${meta.title}" />`
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[\s\S]*?"\s*\/>/,
      `<meta property="og:description" content="${meta.description}" />`
    )
    .replace(
      /<meta\s+property="og:url"\s+content="[\s\S]*?"\s*\/>/,
      `<meta property="og:url" content="${canonicalUrl}" />`
    )
    .replace(
      /<link\s+rel="canonical"\s+href="[\s\S]*?"\s*\/>/,
      `<link rel="canonical" href="${canonicalUrl}" />\n    <meta name="robots" content="${meta.robots}" />`
    );

  const dirPath = path.join(distDir, route);
  fs.mkdirSync(dirPath, { recursive: true });
  fs.writeFileSync(path.join(dirPath, "index.html"), routeHtml);
  fs.writeFileSync(path.join(distDir, `${route}.html`), routeHtml);
}

console.log(
  `Generated SEO-tailored static SPA entry pages for ${Object.keys(routeMeta).length} routes (base: ${BASE_URL}).`
);
