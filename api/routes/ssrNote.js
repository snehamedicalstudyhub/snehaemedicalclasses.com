const fs = require("fs");
const path = require("path");
const Note = require("../models/Note");

const LOCAL_DIST_INDEX = path.resolve(__dirname, "../../client/dist/index.html");
const TEMPLATE_CACHE_TTL_MS = 5 * 60_000;
const templateCache = new Map();

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getPublicSiteUrl(req) {
  const fromSite = String(process.env.SITE_URL || "").trim();
  if (/^https?:\/\//i.test(fromSite)) {
    return fromSite.replace(/\/+$/, "");
  }
  const clientList = String(process.env.CLIENT_URL || "")
    .split(",")
    .map((s) => s.trim().replace(/\/+$/, ""))
    .filter((u) => /^https?:\/\//i.test(u));
  const customDomain = clientList.find(
    (u) => !u.includes("vercel.app") && !u.includes("localhost")
  );
  if (customDomain || clientList[0]) {
    return customDomain || clientList[0];
  }
  const host = String(req?.headers?.["x-forwarded-host"] || req?.headers?.host || "").trim();
  if (host) {
    const proto = host.includes("localhost") || host.startsWith("127.0.0.1") ? "http" : "https";
    return `${proto}://${host}`;
  }
  return "https://www.snehaemedicalclasses.com";
}

function buildFallbackShell() {
  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Sneha e-Medical Classes – Nursing Notes Hub</title>
    <meta name="description" content="Exam-oriented nursing PDF notes." />
    <meta name="keywords" content="Nursing PDF notes, Sneha e-Medical Classes" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="Sneha e-Medical Classes – Nursing Notes Hub" />
    <meta property="og:description" content="Exam-oriented nursing PDF notes." />
    <meta property="og:url" content="https://www.snehaemedicalclasses.com/" />
    <meta property="og:image" content="https://www.snehaemedicalclasses.com/assets/sneha-youtube-logo.jpg" />
    <link rel="canonical" href="https://www.snehaemedicalclasses.com/" />
    <meta name="twitter:card" content="summary" />
    <meta name="twitter:title" content="Sneha e-Medical Classes – Nursing Notes Hub" />
    <meta name="twitter:description" content="Exam-oriented nursing PDF notes." />
    <meta name="twitter:image" content="https://www.snehaemedicalclasses.com/assets/sneha-youtube-logo.jpg" />
  </head>
  <body>
    <div id="root"></div>
  </body>
</html>`;
}

async function getHtmlTemplate(req) {
  if (fs.existsSync(LOCAL_DIST_INDEX)) {
    try {
      return fs.readFileSync(LOCAL_DIST_INDEX, "utf8");
    } catch {
      // Fall through to remote fetch if local file read fails
    }
  }

  const host = String(req.headers["x-forwarded-host"] || req.headers.host || "").trim();
  const proto =
    req.headers["x-forwarded-proto"] ||
    (host.includes("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");
  const origin = host ? `${proto}://${host}` : getPublicSiteUrl(req);
  const now = Date.now();
  const cached = templateCache.get(origin);
  if (cached && now - cached.fetchedAt < TEMPLATE_CACHE_TTL_MS) {
    return cached.html;
  }

  const candidateUrls = [...new Set([`${origin}/index.html`, `${getPublicSiteUrl(req)}/index.html`])];
  for (const url of candidateUrls) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    try {
      const resp = await fetch(url, {
        signal: controller.signal,
        headers: { "User-Agent": "SnehaSSRTemplateFetcher/1.0" },
      });
      if (resp.ok) {
        const html = await resp.text();
        if (html.includes('<div id="root">') && html.includes("</head>")) {
          templateCache.set(origin, { html, fetchedAt: now });
          return html;
        }
      }
    } catch {
      // Try next candidate
    } finally {
      clearTimeout(timer);
    }
  }

  return buildFallbackShell();
}

function buildKeywordsForNote(note) {
  const parts = [
    note.title,
    `${note.title} PDF download`,
    note.courseName ? `${note.courseName} ${note.subject || note.title} notes PDF` : "",
    note.semesterName,
    note.subject,
    note.unitName,
    note.topicName,
    "Sneha e-Medical Classes",
  ]
    .map((v) => String(v || "").trim())
    .filter(Boolean);

  const combined = parts.join(" ").toLowerCase();
  if (combined.includes("advanced nursing practice")) {
    parts.push("advance nursing practice notes pdf", "advance nursing practise");
  }
  if (combined.includes("competitive")) {
    parts.push("NORCET notes", "RML notes download", "UPUMS notes", "KGMU SGPGI DSSSB nursing PDF");
  }
  return [...new Set(parts)].join(", ");
}

function injectHeadAndRoot(templateHtml, { title, description, keywords, canonicalUrl, ogImage, robots, headExtra, rootInnerHtml }) {
  let html = templateHtml;
  const safeTitle = escapeHtml(title);
  const safeDesc = escapeHtml(description);
  const safeKeywords = escapeHtml(keywords);
  const safeUrl = escapeHtml(canonicalUrl);
  const safeImage = escapeHtml(ogImage);
  const safeRobots = escapeHtml(robots);

  html = html.replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${safeTitle}</title>`);
  html = html.replace(
    /<meta\s+name="description"\s+content="[\s\S]*?"\s*\/?>/i,
    () => `<meta name="description" content="${safeDesc}" />`
  );
  html = html.replace(
    /<meta\s+name="keywords"\s+content="[\s\S]*?"\s*\/?>/i,
    () => `<meta name="keywords" content="${safeKeywords}" />`
  );
  html = html.replace(
    /<meta\s+property="og:title"\s+content="[\s\S]*?"\s*\/?>/i,
    () => `<meta property="og:title" content="${safeTitle}" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"\s+content="[\s\S]*?"\s*\/?>/i,
    () => `<meta property="og:description" content="${safeDesc}" />`
  );
  html = html.replace(
    /<meta\s+property="og:url"\s+content="[\s\S]*?"\s*\/?>/i,
    () => `<meta property="og:url" content="${safeUrl}" />`
  );
  html = html.replace(
    /<meta\s+property="og:image"\s+content="[\s\S]*?"\s*\/?>/i,
    () => `<meta property="og:image" content="${safeImage}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:title"\s+content="[\s\S]*?"\s*\/?>/i,
    () => `<meta name="twitter:title" content="${safeTitle}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:description"\s+content="[\s\S]*?"\s*\/?>/i,
    () => `<meta name="twitter:description" content="${safeDesc}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:image"\s+content="[\s\S]*?"\s*\/?>/i,
    () => `<meta name="twitter:image" content="${safeImage}" />`
  );
  html = html.replace(
    /<link\s+rel="canonical"\s+href="[\s\S]*?"\s*\/?>/i,
    () => `<link rel="canonical" href="${safeUrl}" />\n    <meta name="robots" content="${safeRobots}" />`
  );

  if (headExtra) {
    html = html.replace("</head>", () => `    ${headExtra}\n  </head>`);
  }

  if (html.includes("<!--ssr-root-->")) {
    html = html.replace(
      /<!--ssr-root-->[\s\S]*?<!--\/ssr-root-->/,
      () => `<!--ssr-root-->${rootInnerHtml}<!--/ssr-root-->`
    );
  } else {
    html = html.replace(
      /<div\s+id="root"\s*>[\s\S]*?<\/div>\s*(?=<script)/i,
      () => `<div id="root">${rootInnerHtml}</div>\n    `
    );
  }

  return html;
}

async function renderNoteSsrPage(req, res, next) {
  try {
    const rawSlug = req.params.slug || req.query.slug || "";
    const slug = String(rawSlug).trim().toLowerCase().slice(0, 160);
    const siteUrl = getPublicSiteUrl(req);
    const templateHtml = await getHtmlTemplate(req);

    if (!slug) {
      const html = injectHeadAndRoot(templateHtml, {
        title: "Note Not Specified | Sneha e-Medical Classes",
        description: "Browse nursing PDF notes for ANM, GNM, B.Sc. Nursing, M.Sc. Nursing, Ph.D., and NORCET/RML exams.",
        keywords: "Nursing PDF notes, Sneha e-Medical Classes",
        canonicalUrl: `${siteUrl}/`,
        ogImage: `${siteUrl}/assets/sneha-youtube-logo.jpg`,
        robots: "noindex, nofollow",
        headExtra: "",
        rootInnerHtml: `<main style="max-width:760px;margin:40px auto;padding:20px;font-family:system-ui,sans-serif"><h1>Nursing Note Not Specified</h1><p>Explore all nursing PDF notes on <a href="${escapeHtml(siteUrl)}/">Sneha e-Medical Classes</a>.</p></main>`,
      });
      res.set("Content-Type", "text/html; charset=utf-8");
      return res.status(404).send(html);
    }

    const note = await Note.findOne({ slug, isActive: true })
      .select("-b2FileKey -sampleB2Key -__v")
      .lean();

    if (!note) {
      const html = injectHeadAndRoot(templateHtml, {
        title: "Nursing Note Not Found | Sneha e-Medical Classes",
        description: "This nursing PDF note could not be found. Browse all available nursing courses and exam notes.",
        keywords: "Nursing PDF notes, Sneha e-Medical Classes",
        canonicalUrl: `${siteUrl}/note/${encodeURIComponent(slug)}`,
        ogImage: `${siteUrl}/assets/sneha-youtube-logo.jpg`,
        robots: "noindex, nofollow",
        headExtra: "",
        rootInnerHtml: `<main style="max-width:760px;margin:40px auto;padding:20px;font-family:system-ui,sans-serif"><h1>Nursing Note Not Found</h1><p>Browse active nursing notes on <a href="${escapeHtml(siteUrl)}/">Sneha e-Medical Classes</a>.</p></main>`,
      });
      res.set("Content-Type", "text/html; charset=utf-8");
      return res.status(404).send(html);
    }

    const relatedOr = [];
    if (note.subject) relatedOr.push({ subject: note.subject });
    if (note.courseName) relatedOr.push({ courseName: note.courseName });
    const relatedNotes = relatedOr.length
      ? await Note.find({
          isActive: true,
          _id: { $ne: note._id },
          $or: relatedOr,
        })
          .select("title slug courseName subject priceInr pageCount")
          .sort({ createdAt: -1 })
          .limit(4)
          .lean()
      : [];

    const canonicalUrl = `${siteUrl}/note/${encodeURIComponent(note.slug)}`;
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
    const isCompetitive = /competitive|norcet|rml|upums|kgmu|sgpgi/i.test(
      `${note.courseName || ""} ${note.semesterOrExam || ""}`
    );
    const examLabel = isCompetitive
      ? "NORCET, RML, UPUMS, KGMU, SGPGI, DSSSB, RRB, ESIC, CHO & Army Nursing "
      : "";
    const pageTitle = `${note.title}${topicPart}${unitPart} – ${coursePart}PDF Notes Download | Sneha e-Medical Classes`;
    const pageDesc = `${coursePart}${subjectPart}${note.unitName ? `${note.unitName} ` : ""}${note.topicName ? `${note.topicName} ` : ""}${examLabel}exam-oriented nursing PDF notes (${note.pageCount} pages, ₹${note.priceInr}). ${String(
      note.description || ""
    ).slice(0, 140)} Preview free sample & read instantly via UPI.`;
    const keywords = buildKeywordsForNote(note);
    const ogImage =
      note.coverImageUrl && /^https:\/\//i.test(note.coverImageUrl)
        ? note.coverImageUrl
        : `${siteUrl}/assets/sneha-youtube-logo.jpg`;

    const productLd = {
      "@context": "https://schema.org",
      "@type": "Product",
      name: `${note.title}${topicPart}`,
      description: `${note.description || pageDesc}${isCompetitive ? ` Useful for ${examLabel.trim()}.` : ""}`,
      image: ogImage,
      category: [note.courseName || "Nursing", note.semesterName, note.subject || "Medical Notes", note.unitName, note.topicName]
        .filter(Boolean)
        .join(" / "),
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
    };

    const breadcrumbLd = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${siteUrl}/` },
        { "@type": "ListItem", position: 2, name: note.title, item: canonicalUrl },
      ],
    };

    const headExtra = `<script type="application/ld+json">${JSON.stringify(productLd).replace(/</g, "\\u003c")}</script>\n    <script type="application/ld+json">${JSON.stringify(breadcrumbLd).replace(/</g, "\\u003c")}</script>`;

    const pillStyle =
      "display:inline-block;padding:6px 12px;border-radius:999px;background:#eef6ff;border:1px solid #c7e0f7;color:#0c2d57;text-decoration:none;font-size:13px;font-weight:600;margin:4px 4px 0 0;";

    const relatedLinksHtml = relatedNotes.length
      ? `<h2 style="font-size:16px;color:#0c2d57;margin:18px 0 8px;">Related Nursing Notes</h2><div>${relatedNotes
          .map(
            (rel) =>
              `<a style="${pillStyle}" href="${escapeHtml(siteUrl)}/note/${encodeURIComponent(rel.slug)}">${escapeHtml(rel.title)} — ₹${escapeHtml(rel.priceInr)}</a>`
          )
          .join("")}</div>`
      : "";

    const rootInnerHtml = `<div style="min-height:100vh;background:#f4f9ff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#12365b;">
      <div style="background:#0c2d57;color:#ffffff;padding:14px 20px;border-bottom:3px solid #f59e0b;">
        <div style="max-width:860px;margin:0 auto;display:flex;align-items:center;justify-content:space-between;gap:12px;">
          <div>
            <div style="font-size:16px;font-weight:800;">Sneha E Medical Classes</div>
            <div style="font-size:10px;letter-spacing:1.6px;color:#ffd75e;font-weight:700;text-transform:uppercase;">NURSING NOTES HUB</div>
          </div>
          <span style="font-size:11.5px;font-weight:700;color:#d9eeff;">Instant UPI PDF Access</span>
        </div>
      </div>
      <main style="max-width:860px;margin:20px auto;padding:24px;border-radius:16px;background:#ffffff;border:1px solid #dce9f5;box-shadow:0 6px 20px rgba(12,45,87,0.06);line-height:1.5;">
        <nav aria-label="Breadcrumb" style="font-size:12.5px;color:#4b6b88;margin-bottom:10px;"><a style="color:#0c2d57;text-decoration:none;font-weight:600;" href="${escapeHtml(siteUrl)}/">Home</a> &rsaquo; <span>${escapeHtml(note.courseName || "Nursing Notes")}</span> &rsaquo; <span>${escapeHtml(note.title)}</span></nav>
        <h1 style="font-size:24px;font-weight:800;color:#0c2d57;margin:0 0 8px;">${escapeHtml(note.title)}${escapeHtml(topicPart)}</h1>
        <p style="font-size:13.5px;color:#355370;margin:6px 0;"><strong>Course:</strong> ${escapeHtml(note.courseName || "Nursing")} ${note.semesterName ? `| <strong>Term:</strong> ${escapeHtml(note.semesterName)}` : note.semesterOrExam ? `| <strong>Exam / Track:</strong> ${escapeHtml(note.semesterOrExam)}` : ""} ${note.subject ? `| <strong>Subject:</strong> ${escapeHtml(note.subject)}` : ""} ${note.unitName ? `| <strong>Unit:</strong> ${escapeHtml(note.unitName)}` : ""} ${note.topicName ? `| <strong>Topic:</strong> ${escapeHtml(note.topicName)}` : ""}</p>
        <p style="font-size:14px;color:#15803d;font-weight:700;margin:6px 0;">Price: ₹${escapeHtml(note.priceInr)} | ${escapeHtml(note.pageCount)} pages | Instant UPI access</p>
        <p style="font-size:14px;color:#355370;margin:8px 0;">${escapeHtml(note.description || "")}</p>
        ${isCompetitive ? `<p style="font-size:13px;color:#0f5c56;margin:8px 0;"><strong>Exams Covered:</strong> NORCET, UPUMS, RML, KGMU, SGPGI, DSSSB, RRB, GMCH, ESIC, CHO &amp; Army Nursing.</p>` : ""}
        <p style="margin-top:14px;"><a style="display:inline-block;padding:10px 18px;border-radius:10px;background:#16a34a;color:#ffffff;text-decoration:none;font-weight:700;font-size:13.5px;margin-right:8px;" href="${escapeHtml(canonicalUrl)}">Buy &amp; Read ${escapeHtml(note.title)}</a><a style="display:inline-block;padding:10px 16px;border-radius:10px;background:#eef6ff;color:#0c2d57;text-decoration:none;font-weight:700;font-size:13.5px;" href="${escapeHtml(siteUrl)}/">Browse All Notes</a></p>
        ${relatedLinksHtml}
      </main>
      <footer style="background:#092f61;color:#e5f3ff;padding:18px 20px;margin-top:24px;font-size:12px;">
        <div style="max-width:860px;margin:0 auto;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;">
          <nav aria-label="Legal and support links">
            <a style="color:#b9d9f7;text-decoration:none;margin-right:14px;" href="${escapeHtml(siteUrl)}/about">About Us</a>
            <a style="color:#b9d9f7;text-decoration:none;margin-right:14px;" href="${escapeHtml(siteUrl)}/contact">Contact Us</a>
            <a style="color:#b9d9f7;text-decoration:none;margin-right:14px;" href="${escapeHtml(siteUrl)}/recover">Find My Order</a>
            <a style="color:#b9d9f7;text-decoration:none;margin-right:14px;" href="${escapeHtml(siteUrl)}/privacy-policy">Privacy Policy</a>
            <a style="color:#b9d9f7;text-decoration:none;margin-right:14px;" href="${escapeHtml(siteUrl)}/terms">Terms &amp; Conditions</a>
            <a style="color:#b9d9f7;text-decoration:none;" href="${escapeHtml(siteUrl)}/refund-policy">Refund Policy</a>
          </nav>
          <span style="color:#b9d9f7;">© 2026 Sneha e-Medical Classes</span>
        </div>
      </footer>
    </div>`;

    const html = injectHeadAndRoot(templateHtml, {
      title: pageTitle,
      description: pageDesc,
      keywords,
      canonicalUrl,
      ogImage,
      robots: "index, follow",
      headExtra,
      rootInnerHtml,
    });

    res.set("Content-Type", "text/html; charset=utf-8");
    res.set("Cache-Control", "public, s-maxage=300, stale-while-revalidate=600");
    return res.status(200).send(html);
  } catch (err) {
    return next(err);
  }
}

module.exports = { renderNoteSsrPage };
