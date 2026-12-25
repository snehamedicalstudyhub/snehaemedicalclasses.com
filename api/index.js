const path = require("path");
const dotenv = require("dotenv");

dotenv.config({ path: path.resolve(__dirname, "../.env") });
dotenv.config({ path: path.resolve(__dirname, ".env") });

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const mongoose = require("mongoose");
const connectDB = require("./config/db");

const notesRoutes = require("./routes/notes");
const ordersRoutes = require("./routes/orders");
const adminRoutes = require("./routes/admin");
const youtubeRoutes = require("./routes/youtube");
const Note = require("./models/Note");
const { renderNoteSsrPage } = require("./routes/ssrNote");
const { SEO_LANDING_PATHS } = require("./data/seoPaths");

const app = express();
app.set("trust proxy", 1);

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: [
          "'self'",
          "https://checkout.razorpay.com",
          "https://cdn.razorpay.com",
          "https://accounts.google.com/gsi/client",
        ],
        styleSrc: ["'self'", "'unsafe-inline'", "https://accounts.google.com/gsi/style"],
        imgSrc: [
          "'self'",
          "data:",
          "blob:",
          "https://i.ytimg.com",
          "https://*.googleusercontent.com",
          "https://*.razorpay.com",
          "https://*.backblazeb2.com",
        ],
        fontSrc: ["'self'", "data:"],
        workerSrc: ["'self'", "blob:"],
        childSrc: [
          "'self'",
          "blob:",
          "https://api.razorpay.com",
          "https://checkout.razorpay.com",
          "https://accounts.google.com/gsi/",
        ],
        frameSrc: [
          "https://api.razorpay.com",
          "https://checkout.razorpay.com",
          "https://accounts.google.com/gsi/",
        ],
        connectSrc: [
          "'self'",
          "https://*.backblazeb2.com",
          "https://api.razorpay.com",
          "https://lumberjack.razorpay.com",
          "https://lumberjack-cx.razorpay.com",
          "https://checkout.razorpay.com",
          "https://accounts.google.com/gsi/",
          "https://oauth2.googleapis.com",
        ],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'", "https://api.razorpay.com", "https://checkout.razorpay.com"],
        frameAncestors: ["'none'"],
        upgradeInsecureRequests: [],
      },
    },
    crossOriginResourcePolicy: false,
    crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" },
  })
);

const allowedOrigins = (process.env.CLIENT_URL || "")
  .split(",")
  .map((s) => s.trim().replace(/\/+$/, ""))
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("CORS origin not allowed"));
    },
    credentials: true,
  })
);

app.use(
  express.json({
    limit: "200kb",
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  })
);

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "Sneha e-Medical Classes – Nursing Notes Hub API",
    dbState: mongoose.connection.readyState,
    timestamp: new Date().toISOString(),
  });
});

async function requireDatabase(_req, res, next) {
  try {
    await connectDB();
    next();
  } catch (err) {
    res.status(503).json({
      error: "Database connection unavailable. Check MONGODB_URI configuration.",
    });
  }
}

app.use("/api/notes", requireDatabase, notesRoutes);
app.use("/api/orders", requireDatabase, ordersRoutes);
app.use("/api/admin", requireDatabase, adminRoutes);
app.use("/api/youtube", youtubeRoutes);
app.get(["/note", "/note/:slug"], requireDatabase, renderNoteSsrPage);

function getPublicSiteUrl() {
  const fromSite = String(process.env.SITE_URL || "").trim();
  if (/^https?:\/\//i.test(fromSite)) {
    return fromSite.replace(/\/+$/, "");
  }
  const clientList = String(process.env.CLIENT_URL || "")
    .split(",")
    .map((s) => s.trim().replace(/\/+$/, ""))
    .filter((u) => /^https?:\/\//i.test(u));
  const customDomain = clientList.find((u) => !u.includes("vercel.app") && !u.includes("localhost"));
  return customDomain || clientList[0] || "https://www.snehaemedicalclasses.com";
}

function escapeXml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

app.get("/robots.txt", (_req, res) => {
  const siteUrl = getPublicSiteUrl();
  res.set("Content-Type", "text/plain; charset=utf-8");
  res.set("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
  res.send(
    `User-agent: *\nAllow: /\nAllow: /api/notes\nAllow: /api/youtube\nDisallow: /api/\nDisallow: /admin\nDisallow: /adminmanagenotes\nDisallow: /adminorders\n\nSitemap: ${siteUrl}/sitemap.xml\n`
  );
});

app.get("/sitemap.xml", requireDatabase, async (_req, res, next) => {
  try {
    const siteUrl = getPublicSiteUrl();
    const staticEntries = [
      { path: "/", changefreq: "daily", priority: "1.0" },
      ...SEO_LANDING_PATHS.map((p) => ({
        path: p,
        changefreq: "weekly",
        priority: p.split("/").length <= 3 ? "0.9" : "0.85",
      })),
      { path: "/recover", changefreq: "monthly", priority: "0.7" },
      { path: "/about", changefreq: "monthly", priority: "0.7" },
      { path: "/contact", changefreq: "monthly", priority: "0.7" },
      { path: "/privacy-policy", changefreq: "yearly", priority: "0.4" },
      { path: "/terms", changefreq: "yearly", priority: "0.4" },
      { path: "/refund-policy", changefreq: "yearly", priority: "0.4" },
    ];

    const activeNotes = await Note.find({ isActive: true })
      .select("slug updatedAt createdAt -_id")
      .sort({ updatedAt: -1 })
      .limit(5000)
      .lean();

    const urlsXml = [
      ...staticEntries.map(
        (entry) =>
          `  <url>\n    <loc>${escapeXml(siteUrl + entry.path)}</loc>\n    <changefreq>${entry.changefreq}</changefreq>\n    <priority>${entry.priority}</priority>\n  </url>`
      ),
      ...activeNotes.map((n) => {
        const lastmodDate = n.updatedAt || n.createdAt;
        const lastmod = lastmodDate
          ? `\n    <lastmod>${new Date(lastmodDate).toISOString().split("T")[0]}</lastmod>`
          : "";
        return `  <url>\n    <loc>${escapeXml(`${siteUrl}/note/${encodeURIComponent(n.slug)}`)}</loc>${lastmod}\n    <changefreq>weekly</changefreq>\n    <priority>0.85</priority>\n  </url>`;
      }),
    ].join("\n");

    res.set("Content-Type", "application/xml; charset=utf-8");
    res.set("Cache-Control", "public, s-maxage=60, stale-while-revalidate=120");
    return res.send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlsXml}\n</urlset>`
    );
  } catch (err) {
    return next(err);
  }
});

app.use("/api/*", (_req, res) => {
  res.status(404).json({ error: "API route not found." });
});

app.use((err, _req, res, _next) => {
  console.error("API Error:", err.message || err);
  const status = err.statusCode || err.status || 500;
  res.status(status).json({
    error: status >= 500 ? "Internal server error. Please try again shortly." : err.message,
  });
});

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  app.listen(port, () => {
    console.log(`Sneha Nursing Notes API running at http://localhost:${port}`);
  });
}

module.exports = app;
