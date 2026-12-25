const crypto = require("crypto");
const express = require("express");
const mongoose = require("mongoose");
const Note = require("../models/Note");
const Order = require("../models/Order");
const { createPresignedUploadUrl, deleteB2Object } = require("../config/b2");
const { notifyIndexNowForNote } = require("../config/indexNow");
const { createRateLimiter, getClientIp } = require("../middleware/rateLimit");

const router = express.Router();
const adminLimiter = createRateLimiter({ windowMs: 60_000, max: 60 });
const MAX_FAILED_ADMIN_ATTEMPTS = 6;
const FAILED_ADMIN_WINDOW_MS = 5 * 60_000;

// Separate hardcoded password specifically for Paid/Unpaid Orders & Revenue view
// (can also be overridden via ADMIN_ORDERS_SECRET_KEY env var if ever needed).
const DEFAULT_ORDERS_SECRET_KEY = "Sneha@Orders2026";

const VALID_NOTE_TYPES = new Set(["topic", "unit", "subject", "semester", "course"]);

function isSafeB2Key(key, prefix) {
  return (
    typeof key === "string" &&
    key.startsWith(prefix) &&
    !key.includes("..") &&
    key.length <= 240
  );
}

function isSafeAssetUrl(url) {
  if (!url) return true;
  return /^https:\/\//i.test(url) || (url.startsWith("/") && !url.startsWith("//"));
}

async function deleteUnreferencedB2Keys(keys) {
  const uniqueKeys = [...new Set((keys || []).map((k) => String(k || "").trim()).filter(Boolean))];
  const deletedKeys = [];
  for (const key of uniqueKeys) {
    try {
      const stillUsed = await Note.exists({
        $or: [{ b2FileKey: key }, { sampleB2Key: key }],
      });
      if (!stillUsed) {
        const res = await deleteB2Object(key);
        if (res.deleted) deletedKeys.push(key);
      }
    } catch (err) {
      console.error(`Failed to delete B2 object ${key}:`, err.message);
    }
  }
  return deletedKeys;
}

function isTimingSafeMatch(expectedKey, providedKey) {
  if (!expectedKey || typeof providedKey !== "string") {
    return false;
  }
  const expectedBuf = Buffer.from(expectedKey, "utf8");
  const providedBuf = Buffer.from(providedKey, "utf8");
  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

/**
 * Build a rate-limited, timing-safe header secret check middleware.
 */
function createKeyAuthMiddleware({
  getExpectedKey,
  missingConfigMessage,
  headerName,
  errorStatus,
  errorMessage,
  rateErrorMessage,
}) {
  const failedBuckets = new Map();
  return (req, res, next) => {
    const expectedKey = getExpectedKey();
    if (!expectedKey) {
      return res.status(500).json({ error: missingConfigMessage || "Secret key is not configured." });
    }

    const ip = getClientIp(req);
    const now = Date.now();
    const failRecord = failedBuckets.get(ip);
    if (
      failRecord &&
      now - failRecord.start < FAILED_ADMIN_WINDOW_MS &&
      failRecord.count >= MAX_FAILED_ADMIN_ATTEMPTS
    ) {
      return res.status(429).json({ error: rateErrorMessage });
    }

    const providedKey = req.headers[headerName];
    if (!isTimingSafeMatch(expectedKey, providedKey)) {
      if (!failRecord || now - failRecord.start >= FAILED_ADMIN_WINDOW_MS) {
        failedBuckets.set(ip, { start: now, count: 1 });
        if (failedBuckets.size > 1000) {
          for (const [k, v] of failedBuckets.entries()) {
            if (now - v.start >= FAILED_ADMIN_WINDOW_MS) failedBuckets.delete(k);
          }
        }
      } else {
        failRecord.count += 1;
      }
      return res.status(errorStatus).json({ error: errorMessage });
    }

    failedBuckets.delete(ip);
    return next();
  };
}

const requireAdmin = createKeyAuthMiddleware({
  getExpectedKey: () => process.env.ADMIN_SECRET_KEY,
  missingConfigMessage: "ADMIN_SECRET_KEY is not configured on the server.",
  headerName: "x-admin-key",
  errorStatus: 401,
  errorMessage: "Unauthorized: invalid or missing Admin Secret Key.",
  rateErrorMessage: "Too many failed Admin Key attempts. Please wait 5 minutes before trying again.",
});

const requireOrdersAccess = createKeyAuthMiddleware({
  getExpectedKey: () => (process.env.ADMIN_ORDERS_SECRET_KEY || DEFAULT_ORDERS_SECRET_KEY).trim(),
  missingConfigMessage: "Orders password is not configured on the server.",
  headerName: "x-orders-key",
  errorStatus: 403,
  errorMessage: "Invalid Orders & Revenue password.",
  rateErrorMessage:
    "Too many failed Orders password attempts. Please wait 5 minutes before trying again.",
});

function slugify(text) {
  return String(text || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function buildSemesterOrExamLabel({ semesterOrExam, courseName, semesterName }) {
  if (semesterOrExam && String(semesterOrExam).trim()) {
    return String(semesterOrExam).trim();
  }
  const parts = [courseName, semesterName]
    .map((v) => String(v || "").trim())
    .filter(Boolean);
  return parts.join(" · ") || "";
}

router.use((_req, res, next) => {
  res.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
  res.set("Pragma", "no-cache");
  next();
});
router.use(adminLimiter, requireAdmin);

/**
 * GET /api/admin/notes
 * List all notes (active & hidden) for the Admin management dashboard.
 */
router.get("/notes", async (_req, res, next) => {
  try {
    const notes = await Note.find({})
      .select("+b2FileKey +sampleB2Key -__v")
      .sort({ createdAt: -1 })
      .lean();
    res.json({ notes });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/admin/upload-url
 * Generate a 15-minute presigned PUT URL for uploading a PDF or ZIP directly
 * from browser to Backblaze B2 under organized type folders (notes/<type>/ or samples/<type>/).
 */
router.post("/upload-url", async (req, res, next) => {
  try {
    const {
      filename,
      folder = "notes",
      noteType = "subject",
      contentType = "application/pdf",
    } = req.body || {};

    if (!filename || typeof filename !== "string") {
      return res.status(400).json({ error: "Filename is required." });
    }

    const cleanType = VALID_NOTE_TYPES.has(String(noteType).toLowerCase())
      ? String(noteType).toLowerCase()
      : "subject";

    const isSample = folder === "samples";
    const lowerFilename = filename.toLowerCase();
    const isZip =
      !isSample &&
      (lowerFilename.endsWith(".zip") ||
        contentType === "application/zip" ||
        contentType === "application/x-zip-compressed");

    const isPdf =
      lowerFilename.endsWith(".pdf") || contentType === "application/pdf";

    if (!isPdf && !isZip) {
      return res.status(400).json({
        error: isSample
          ? "Free sample files must be PDF (.pdf)."
          : "Only PDF (.pdf) or ZIP (.zip) files are allowed.",
      });
    }

    const ext = isZip ? "zip" : "pdf";
    const finalContentType = isZip ? "application/zip" : "application/pdf";
    const baseName =
      slugify(filename.replace(/\.(pdf|zip)$/i, "")) || "nursing-note";
    const stamp = `${Date.now()}-${crypto.randomBytes(2).toString("hex")}`;
    const prefix = isSample ? `samples/${cleanType}` : `notes/${cleanType}`;
    const fileKey = `${prefix}/${stamp}-${baseName}.${ext}`;

    const uploadUrl = await createPresignedUploadUrl(fileKey, finalContentType);
    return res.json({
      uploadUrl,
      fileKey,
      contentType: finalContentType,
      fileFormat: ext,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/admin/notes
 * Protected by x-admin-key header matching ADMIN_SECRET_KEY.
 */
router.post("/notes", async (req, res, next) => {
  try {
    const {
      title,
      slug,
      noteType = "subject",
      courseName = "",
      semesterName = "",
      subject,
      unitName = "",
      topicName = "",
      semesterOrExam,
      description,
      pageCount,
      priceInr,
      fileFormat,
      coverImageUrl,
      samplePdfUrl,
      sampleB2Key,
      icon,
      b2FileKey,
      isActive,
    } = req.body || {};

    const cleanType = String(noteType || "subject").trim().toLowerCase();
    if (!VALID_NOTE_TYPES.has(cleanType)) {
      return res.status(400).json({ error: "Invalid noteType selected." });
    }

    if (!title || !subject || !description || !pageCount || !priceInr || !b2FileKey) {
      return res.status(400).json({
        error:
          "Missing required fields: title, subject, description, pageCount, priceInr, and paid PDF/ZIP file are required.",
      });
    }

    const parsedPages = Number(pageCount);
    const parsedPrice = Number(priceInr);
    if (
      !Number.isFinite(parsedPages) ||
      parsedPages < 1 ||
      !Number.isFinite(parsedPrice) ||
      parsedPrice < 1
    ) {
      return res.status(400).json({
        error: "Page count and price in INR must be positive numbers.",
      });
    }

    let finalSlug = slug ? slugify(slug) : slugify(title);
    if (!finalSlug) {
      return res.status(400).json({ error: "Unable to generate a valid slug." });
    }

    const existing = await Note.findOne({ slug: finalSlug });
    if (existing) {
      finalSlug = `${finalSlug}-${Date.now().toString().slice(-4)}`;
    }

    const cleanB2Key = String(b2FileKey).trim();
    if (!isSafeB2Key(cleanB2Key, "notes/")) {
      return res.status(400).json({ error: "Invalid paid notes file key." });
    }

    const cleanCoverUrl = coverImageUrl ? String(coverImageUrl).trim() : "";
    const cleanSampleUrl = samplePdfUrl ? String(samplePdfUrl).trim() : "";
    if (!isSafeAssetUrl(cleanCoverUrl) || !isSafeAssetUrl(cleanSampleUrl)) {
      return res.status(400).json({ error: "Invalid cover or sample URL protocol." });
    }

    const resolvedFormat =
      fileFormat === "zip" || cleanB2Key.toLowerCase().endsWith(".zip")
        ? "zip"
        : "pdf";

    const cleanSampleB2Key = sampleB2Key ? String(sampleB2Key).trim() : "";
    if (cleanSampleB2Key && !isSafeB2Key(cleanSampleB2Key, "samples/")) {
      return res.status(400).json({ error: "Invalid sample PDF file key." });
    }

    const resolvedSampleUrl = cleanSampleB2Key
      ? `/api/notes/${finalSlug}/sample`
      : cleanSampleUrl;

    const created = await Note.create({
      title: String(title).trim(),
      slug: finalSlug,
      noteType: cleanType,
      courseName: String(courseName || "").trim(),
      semesterName: String(semesterName || "").trim(),
      subject: String(subject).trim(),
      unitName: String(unitName || "").trim(),
      topicName: String(topicName || "").trim(),
      semesterOrExam: buildSemesterOrExamLabel({
        semesterOrExam,
        courseName,
        semesterName,
      }),
      description: String(description).trim(),
      pageCount: parsedPages,
      priceInr: parsedPrice,
      fileFormat: resolvedFormat,
      coverImageUrl: cleanCoverUrl,
      samplePdfUrl: resolvedSampleUrl,
      sampleB2Key: cleanSampleB2Key,
      icon: icon ? String(icon).trim() : "📘",
      b2FileKey: cleanB2Key,
      isActive: typeof isActive === "boolean" ? isActive : true,
    });

    const noteObj = created.toObject();
    if (noteObj.isActive) {
      await notifyIndexNowForNote(noteObj.slug);
    }
    return res.status(201).json({ note: noteObj });
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /api/admin/notes/:id
 * Update an existing nursing note listing.
 */
router.patch("/notes/:id", async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: "Invalid note ID." });
    }

    const existing = await Note.findById(id).select("+b2FileKey +sampleB2Key");
    if (!existing) {
      return res.status(404).json({ error: "Note not found." });
    }

    const previousB2Key = existing.b2FileKey || "";
    const previousSampleKey = existing.sampleB2Key || "";

    const body = req.body || {};
    if (body.title !== undefined) {
      const cleanTitle = String(body.title).trim();
      if (!cleanTitle) return res.status(400).json({ error: "Title cannot be empty." });
      existing.title = cleanTitle;
    }
    if (body.noteType !== undefined) {
      const cleanType = String(body.noteType).trim().toLowerCase();
      if (!VALID_NOTE_TYPES.has(cleanType)) {
        return res.status(400).json({ error: "Invalid noteType selected." });
      }
      existing.noteType = cleanType;
    }
    if (body.courseName !== undefined) existing.courseName = String(body.courseName).trim();
    if (body.semesterName !== undefined) existing.semesterName = String(body.semesterName).trim();
    if (body.subject !== undefined) {
      const cleanSubject = String(body.subject).trim();
      if (!cleanSubject) return res.status(400).json({ error: "Subject cannot be empty." });
      existing.subject = cleanSubject;
    }
    if (body.unitName !== undefined) existing.unitName = String(body.unitName).trim();
    if (body.topicName !== undefined) existing.topicName = String(body.topicName).trim();
    if (
      body.semesterOrExam !== undefined ||
      body.courseName !== undefined ||
      body.semesterName !== undefined
    ) {
      existing.semesterOrExam = buildSemesterOrExamLabel({
        semesterOrExam: body.semesterOrExam,
        courseName: existing.courseName,
        semesterName: existing.semesterName,
      });
    }
    if (body.description !== undefined) {
      const cleanDesc = String(body.description).trim();
      if (!cleanDesc) return res.status(400).json({ error: "Description cannot be empty." });
      existing.description = cleanDesc;
    }
    if (body.pageCount !== undefined) {
      const p = Number(body.pageCount);
      if (!Number.isFinite(p) || p < 1) {
        return res.status(400).json({ error: "Page count must be a positive number." });
      }
      existing.pageCount = p;
    }
    if (body.priceInr !== undefined) {
      const pr = Number(body.priceInr);
      if (!Number.isFinite(pr) || pr < 1) {
        return res.status(400).json({ error: "Price in INR must be a positive number." });
      }
      existing.priceInr = pr;
    }
    if (body.icon !== undefined) existing.icon = String(body.icon).trim() || "📘";
    if (body.coverImageUrl !== undefined) {
      const cleanCover = String(body.coverImageUrl).trim();
      if (!isSafeAssetUrl(cleanCover)) {
        return res.status(400).json({ error: "Invalid cover image URL protocol." });
      }
      existing.coverImageUrl = cleanCover;
    }
    if (body.b2FileKey !== undefined && String(body.b2FileKey).trim()) {
      const nextB2Key = String(body.b2FileKey).trim();
      if (!isSafeB2Key(nextB2Key, "notes/")) {
        return res.status(400).json({ error: "Invalid paid notes file key." });
      }
      existing.b2FileKey = nextB2Key;
      existing.fileFormat = existing.b2FileKey.toLowerCase().endsWith(".zip")
        ? "zip"
        : "pdf";
    }
    if (body.fileFormat === "pdf" || body.fileFormat === "zip") {
      existing.fileFormat = body.fileFormat;
    }
    if (body.sampleB2Key !== undefined) {
      const nextSampleKey = String(body.sampleB2Key).trim();
      if (nextSampleKey && !isSafeB2Key(nextSampleKey, "samples/")) {
        return res.status(400).json({ error: "Invalid sample PDF file key." });
      }
      existing.sampleB2Key = nextSampleKey;
      if (existing.sampleB2Key) {
        existing.samplePdfUrl = `/api/notes/${existing.slug}/sample`;
      }
    }
    if (body.samplePdfUrl !== undefined && !existing.sampleB2Key) {
      const nextSampleUrl = String(body.samplePdfUrl).trim();
      if (!isSafeAssetUrl(nextSampleUrl)) {
        return res.status(400).json({ error: "Invalid sample URL protocol." });
      }
      existing.samplePdfUrl = nextSampleUrl;
    }
    if (typeof body.isActive === "boolean") {
      existing.isActive = body.isActive;
    }

    await existing.save();

    const replacedKeys = [];
    if (previousB2Key && previousB2Key !== existing.b2FileKey) {
      replacedKeys.push(previousB2Key);
    }
    if (previousSampleKey && previousSampleKey !== existing.sampleB2Key) {
      replacedKeys.push(previousSampleKey);
    }
    if (replacedKeys.length > 0) {
      await deleteUnreferencedB2Keys(replacedKeys);
    }

    await notifyIndexNowForNote(existing.slug);
    return res.json({ note: existing.toObject() });
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/admin/notes/:id
 * Remove a note listing from MongoDB AND delete its PDF/ZIP + sample files from Backblaze B2.
 * Guards against breaking existing buyers' Order ID access unless ?force=1 is passed.
 */
router.delete("/notes/:id", async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: "Invalid note ID." });
    }
    const paidOrderCount = await Order.countDocuments({ noteId: id, status: "PAID" });
    if (paidOrderCount > 0 && req.query.force !== "1") {
      return res.status(409).json({
        error: `Cannot delete this note because ${paidOrderCount} paid ${
          paidOrderCount === 1 ? "order exists" : "orders exist"
        }. Deleting it will break existing buyers' Order ID access. Use Hide instead, or pass ?force=1 to force delete.`,
        requiresForce: true,
        paidOrderCount,
      });
    }
    const deleted = await Note.findByIdAndDelete(id).select("+b2FileKey +sampleB2Key");
    if (!deleted) {
      return res.status(404).json({ error: "Note not found." });
    }
    const deletedB2Keys = await deleteUnreferencedB2Keys([
      deleted.b2FileKey,
      deleted.sampleB2Key,
    ]);
    await notifyIndexNowForNote(deleted.slug);
    return res.json({ deleted: true, id, deletedB2Keys });
  } catch (err) {
    next(err);
  }
});

function formatAdminOrder(o) {
  return {
    _id: o._id,
    orderNumber: o.orderNumber,
    buyerName: o.buyerName,
    buyerEmail: o.buyerEmail,
    buyerPhone: o.buyerPhone,
    amountInr: o.amountInr,
    status: o.status,
    razorpayOrderId: o.razorpayOrderId || "",
    razorpayPaymentId: o.razorpayPaymentId || "",
    downloadCount: o.downloadCount || 0,
    maxDownloads: o.maxDownloads || 3,
    invoiceSentAt: o.invoiceSentAt || null,
    createdAt: o.createdAt,
    noteTitle: o.noteId?.title || "Deleted / Archived Note",
    noteSubject: o.noteId?.subject || "",
    noteType: o.noteId?.noteType || "",
  };
}

/**
 * GET /api/admin/orders
 * Returns PAID orders + revenue summary strictly from PAID orders,
 * plus a separate pendingFailedOrders list for Pending and Failed checkouts.
 * Protected by the separate Orders & Revenue password (x-orders-key).
 */
router.get("/orders", requireOrdersAccess, async (_req, res, next) => {
  try {
    const [paidStats, statusCounts, paidOrders, pendingFailedOrders] = await Promise.all([
      Order.aggregate([
        { $match: { status: "PAID" } },
        {
          $group: {
            _id: null,
            totalPaidOrders: { $sum: 1 },
            totalRevenueInr: { $sum: "$amountInr" },
          },
        },
      ]),
      Order.aggregate([
        { $match: { status: { $in: ["PENDING", "FAILED"] } } },
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
      Order.find({ status: "PAID" })
        .select("-razorpaySignature -__v")
        .populate("noteId", "title subject semesterOrExam noteType")
        .sort({ createdAt: -1 })
        .limit(250)
        .lean(),
      Order.find({ status: { $in: ["PENDING", "FAILED"] } })
        .select("-razorpaySignature -__v")
        .populate("noteId", "title subject semesterOrExam noteType")
        .sort({ createdAt: -1 })
        .limit(200)
        .lean(),
    ]);

    const totalPaidOrders = paidStats[0]?.totalPaidOrders || 0;
    const totalRevenueInr = paidStats[0]?.totalRevenueInr || 0;
    const totalPendingOrders =
      statusCounts.find((s) => s._id === "PENDING")?.count || 0;
    const totalFailedOrders =
      statusCounts.find((s) => s._id === "FAILED")?.count || 0;

    return res.json({
      orders: paidOrders.map(formatAdminOrder),
      pendingFailedOrders: pendingFailedOrders.map(formatAdminOrder),
      summary: {
        totalPaidOrders,
        totalRevenueInr,
        totalPendingOrders,
        totalFailedOrders,
      },
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
