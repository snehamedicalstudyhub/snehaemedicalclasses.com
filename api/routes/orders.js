const crypto = require("crypto");
const express = require("express");
const mongoose = require("mongoose");
const Note = require("../models/Note");
const Order = require("../models/Order");
const { createPresignedPdfUrl, PRESIGN_EXPIRY_SECONDS } = require("../config/b2");
const {
  getRazorpayClient,
  verifyPaymentSignature,
  verifyWebhookSignature,
} = require("../config/razorpay");
const { sendInvoiceOnce } = require("../config/mailer");
const {
  getGoogleClientId,
  isGoogleAuthEnabled,
  verifyGoogleIdToken,
} = require("../config/googleAuth");
const { createRateLimiter } = require("../middleware/rateLimit");

const router = express.Router();
const createOrderLimiter = createRateLimiter({ windowMs: 60_000, max: 12 });
const verifyOrderLimiter = createRateLimiter({ windowMs: 60_000, max: 20 });
const recoverOrderLimiter = createRateLimiter({ windowMs: 60_000, max: 15 });
const CHECKOUT_CLAIM_GRACE_MS = 30 * 60 * 1000;

router.use((req, res, next) => {
  if (req.path !== "/auth-config") {
    res.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
    res.set("Pragma", "no-cache");
  }
  next();
});

async function enforceOrderCheckoutOwnership(existingOrder, googleCredential) {
  if (!isGoogleAuthEnabled() || !existingOrder?.googleSub) {
    return;
  }
  if (typeof googleCredential === "string" && googleCredential.trim().length > 0) {
    const googleUser = await verifyGoogleIdToken(googleCredential);
    if (googleUser.sub !== existingOrder.googleSub) {
      const err = new Error(
        "This order belongs to a different Google account. Please sign in with your purchase Google account on Find My Order."
      );
      err.statusCode = 403;
      throw err;
    }
    return;
  }
  const ageMs = Date.now() - new Date(existingOrder.createdAt || 0).getTime();
  if (existingOrder.status === "PAID" && ageMs > CHECKOUT_CLAIM_GRACE_MS) {
    const err = new Error(
      "Your checkout unlock window expired. Please sign in with Google on Find My Order to open your notes."
    );
    err.statusCode = 403;
    throw err;
  }
}

const DISPOSABLE_EMAIL_DOMAINS = new Set([
  "mailinator.com",
  "tempmail.com",
  "temp-mail.org",
  "10minutemail.com",
  "10minutemail.net",
  "yopmail.com",
  "guerrillamail.com",
  "guerrillamail.info",
  "sharklasers.com",
  "trashmail.com",
  "fakeinbox.com",
  "getnada.com",
  "dispostable.com",
  "maildrop.cc",
  "throwawaymail.com",
  "mintemail.com",
]);

const EMAIL_TYPO_MAP = {
  "gmal.com": "gmail.com",
  "gmial.com": "gmail.com",
  "gmaill.com": "gmail.com",
  "gamil.com": "gmail.com",
  "gnail.com": "gmail.com",
  "gmail.con": "gmail.com",
  "gmail.co": "gmail.com",
  "gmail.cm": "gmail.com",
  "gmail.om": "gmail.com",
  "yaho.com": "yahoo.com",
  "yahoo.con": "yahoo.com",
  "yhoo.com": "yahoo.com",
  "outlok.com": "outlook.com",
  "outlook.con": "outlook.com",
  "hotmal.com": "hotmail.com",
  "hotmail.con": "hotmail.com",
};

const FAKE_PHONE_SEQUENCES = new Set([
  "0123456789",
  "1234567890",
  "9876543210",
  "0987654321",
]);

function normalizePhoneDigits(phone) {
  return String(phone || "").replace(/\D/g, "");
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || "").trim());
}

function validateBuyerEmail(email) {
  const clean = String(email || "").trim().toLowerCase();
  if (clean.length > 160 || !isValidEmail(clean)) {
    return { valid: false, error: "Please enter a valid email address." };
  }
  const domain = clean.split("@")[1] || "";
  if (EMAIL_TYPO_MAP[domain]) {
    return {
      valid: false,
      error: `Did you mean @${EMAIL_TYPO_MAP[domain]}? Please check your email spelling.`,
    };
  }
  if (DISPOSABLE_EMAIL_DOMAINS.has(domain)) {
    return {
      valid: false,
      error: "Temporary or disposable emails are not allowed. Please use your real Gmail/email address.",
    };
  }
  return { valid: true, email: clean };
}

function isValidBuyerPhone(rawPhone) {
  const clean = String(rawPhone || "").trim();
  const digits = normalizePhoneDigits(clean);
  if (digits.length < 10 || digits.length > 15) {
    return {
      valid: false,
      error: "Please enter a valid 10-digit WhatsApp or mobile number.",
    };
  }

  let national10 = digits;
  if (digits.length === 12 && digits.startsWith("91")) {
    national10 = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith("0")) {
    national10 = digits.slice(1);
  }

  if (national10.length === 10) {
    const isInternationalNonIndia =
      digits.length > 10 && !digits.startsWith("91") && !digits.startsWith("0");
    if (!isInternationalNonIndia && !/^[6-9]\d{9}$/.test(national10)) {
      return {
        valid: false,
        error: "Please enter a valid 10-digit mobile number starting with 6, 7, 8, or 9.",
      };
    }
    if (/^(\d)\1{9}$/.test(national10) || FAKE_PHONE_SEQUENCES.has(national10)) {
      return {
        valid: false,
        error: "Please enter your real WhatsApp / mobile number (sample numbers are not allowed).",
      };
    }
  } else if (/^(\d)\1+$/.test(digits)) {
    return {
      valid: false,
      error: "Please enter your real WhatsApp / mobile number.",
    };
  }

  return { valid: true, digits, phone: clean };
}

function maskEmailHint(email) {
  const [local, domain] = String(email || "").split("@");
  if (!local || !domain) return "your purchase email";
  const prefix = local.slice(0, Math.min(2, local.length));
  return `${prefix}***@${domain}`;
}

function buildWatermarkMeta(order) {
  return {
    orderNumber: order.orderNumber,
    buyerName: order.buyerName || "Verified Student",
    buyerEmail: order.buyerEmail || "",
    buyerPhone: order.buyerPhone || "",
  };
}

async function generateUniqueOrderNumber() {
  const year = new Date().getFullYear();
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const code = crypto.randomBytes(3).toString("hex").toUpperCase();
    const candidate = `SNH-${year}-${code}`;
    const existing = await Order.exists({ orderNumber: candidate });
    if (!existing) return candidate;
  }
  const fallback = crypto.randomBytes(4).toString("hex").toUpperCase();
  return `SNH-${year}-${fallback}`;
}

/**
 * GET /api/orders/auth-config
 * Tells the frontend whether Google Sign-In anti-piracy protection is enabled and exposes the public Client ID.
 */
router.get("/auth-config", (_req, res) => {
  res.set("Cache-Control", "public, max-age=60, s-maxage=300");
  return res.json({
    googleAuthEnabled: isGoogleAuthEnabled(),
    googleClientId: getGoogleClientId(),
  });
});

/**
 * POST /api/orders/create
 * Create a PENDING guest order and corresponding Razorpay order.
 */
router.post("/create", createOrderLimiter, async (req, res, next) => {
  try {
    const { noteId, buyerName, buyerEmail, buyerPhone, googleCredential } = req.body || {};

    if (typeof noteId !== "string" || !mongoose.Types.ObjectId.isValid(noteId)) {
      return res.status(400).json({ error: "Please select a valid note." });
    }

    let googleUser = null;
    if (isGoogleAuthEnabled()) {
      try {
        googleUser = await verifyGoogleIdToken(googleCredential);
      } catch (authErr) {
        return res.status(authErr.statusCode || 401).json({ error: authErr.message });
      }
    }

    const rawName =
      typeof buyerName === "string" && buyerName.trim()
        ? buyerName.trim()
        : googleUser?.name || "";
    const rawEmail = googleUser ? googleUser.email : buyerEmail;
    const rawPhone = buyerPhone;

    if (typeof rawName !== "string" || typeof rawEmail !== "string" || typeof rawPhone !== "string") {
      return res.status(400).json({ error: "Please enter valid checkout details." });
    }

    const cleanName = rawName.trim();
    if (cleanName.length < 2 || cleanName.length > 120) {
      return res.status(400).json({ error: "Please enter a valid full name (2–120 characters)." });
    }

    const emailCheck = validateBuyerEmail(rawEmail);
    if (!emailCheck.valid) {
      return res.status(400).json({ error: emailCheck.error });
    }
    const cleanEmail = emailCheck.email;

    const phoneCheck = isValidBuyerPhone(rawPhone);
    if (!phoneCheck.valid) {
      return res.status(400).json({ error: phoneCheck.error });
    }
    const cleanPhone = phoneCheck.phone;

    const note = await Note.findOne({ _id: noteId, isActive: true }).select("-b2FileKey");
    if (!note) {
      return res.status(404).json({ error: "Selected note was not found or is unavailable." });
    }

    const amountPaise = Math.round(Number(note.priceInr) * 100);
    if (!Number.isFinite(amountPaise) || amountPaise < 100) {
      return res.status(400).json({ error: "Invalid note price configured." });
    }
    const orderNumber = await generateUniqueOrderNumber();

    const razorpay = getRazorpayClient();
    const razorpayOrder = await razorpay.orders.create({
      amount: amountPaise,
      currency: "INR",
      receipt: orderNumber,
      notes: {
        orderNumber,
        noteId: String(note._id),
        noteTitle: note.title,
        buyerEmail: cleanEmail,
      },
    });

    const order = await Order.create({
      orderNumber,
      noteId: note._id,
      buyerName: cleanName,
      buyerEmail: cleanEmail,
      googleSub: googleUser ? googleUser.sub : "",
      authProvider: googleUser ? "google" : "guest",
      buyerPhone: cleanPhone,
      amountInr: note.priceInr,
      razorpayOrderId: razorpayOrder.id,
      status: "PENDING",
    });

    return res.status(201).json({
      orderId: order._id,
      orderNumber: order.orderNumber,
      razorpayOrderId: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: "INR",
      keyId: process.env.RAZORPAY_KEY_ID,
      noteTitle: note.title,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/orders/verify
 * Verify Razorpay HMAC signature, mark order PAID, increment downloadCount,
 * and issue a 15-minute Backblaze B2 presigned download URL.
 */
router.post("/verify", verifyOrderLimiter, async (req, res, next) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      googleCredential,
    } = req.body || {};

    if (
      typeof razorpay_order_id !== "string" ||
      typeof razorpay_payment_id !== "string" ||
      typeof razorpay_signature !== "string" ||
      !razorpay_order_id.trim() ||
      !razorpay_payment_id.trim() ||
      !razorpay_signature.trim()
    ) {
      return res.status(400).json({ error: "Missing Razorpay payment verification parameters." });
    }

    const isValid = verifyPaymentSignature(
      razorpay_order_id.trim(),
      razorpay_payment_id.trim(),
      razorpay_signature.trim()
    );

    if (!isValid) {
      return res.status(400).json({ error: "Payment signature verification failed." });
    }

    const existingOrder = await Order.findOne({ razorpayOrderId: razorpay_order_id.trim() });
    if (!existingOrder) {
      return res.status(404).json({ error: "Order not found for this payment." });
    }

    try {
      await enforceOrderCheckoutOwnership(existingOrder, googleCredential);
    } catch (authErr) {
      return res.status(authErr.statusCode || 403).json({ error: authErr.message });
    }

    const note = await Note.findById(existingOrder.noteId).select("+b2FileKey");
    if (!note) {
      return res.status(404).json({ error: "Associated note file was not found." });
    }

    const updatedOrder = await Order.findOneAndUpdate(
      { _id: existingOrder._id },
      {
        $set: {
          status: "PAID",
          razorpayPaymentId: razorpay_payment_id,
          razorpaySignature: razorpay_signature,
        },
        $inc: { downloadCount: 1 },
      },
      { new: true }
    );

    const [viewUrl, invoiceResult] = await Promise.all([
      createPresignedPdfUrl(note.b2FileKey, note.slug || note.title),
      sendInvoiceOnce(updatedOrder._id, note),
    ]);

    return res.json({
      success: true,
      orderNumber: updatedOrder.orderNumber,
      noteTitle: note.title,
      fileFormat: note.fileFormat || "pdf",
      viewUrl,
      expiresInSeconds: PRESIGN_EXPIRY_SECONDS,
      viewCount: updatedOrder.downloadCount,
      unlimitedViews: true,
      watermark: buildWatermarkMeta(updatedOrder),
      invoiceSent: Boolean(invoiceResult?.sent),
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/orders/claim
 * Android/mobile safety endpoint: verifies payment directly with Razorpay API
 * (or MongoDB PAID status from webhook) if the Razorpay frontend handler was
 * dropped during an external UPI app switch or browser tab reload.
 */
router.post("/claim", verifyOrderLimiter, async (req, res, next) => {
  try {
    const { orderNumber, razorpayOrderId, googleCredential } = req.body || {};

    if (
      typeof orderNumber !== "string" ||
      typeof razorpayOrderId !== "string" ||
      !orderNumber.trim() ||
      !razorpayOrderId.trim()
    ) {
      return res.status(400).json({ error: "Missing order lookup parameters." });
    }

    const cleanOrderNumber = orderNumber.trim().toUpperCase().slice(0, 40);
    const cleanRzpOrderId = razorpayOrderId.trim().slice(0, 80);

    const existingOrder = await Order.findOne({
      orderNumber: cleanOrderNumber,
      razorpayOrderId: cleanRzpOrderId,
    });

    if (!existingOrder) {
      return res.status(404).json({ error: "Order not found." });
    }

    try {
      await enforceOrderCheckoutOwnership(existingOrder, googleCredential);
    } catch (authErr) {
      return res.status(authErr.statusCode || 403).json({ error: authErr.message });
    }

    let isPaid = existingOrder.status === "PAID";
    let capturedPaymentId = existingOrder.razorpayPaymentId || "";

    if (!isPaid) {
      try {
        const expectedPaise = Math.round(Number(existingOrder.amountInr) * 100);
        const razorpay = getRazorpayClient();
        const paymentsResp = await razorpay.orders.fetchPayments(cleanRzpOrderId);
        const items = Array.isArray(paymentsResp?.items) ? paymentsResp.items : [];
        const captured = items.find(
          (p) =>
            p.status === "captured" &&
            Number(p.amount) >= expectedPaise &&
            String(p.currency || "INR").toUpperCase() === "INR"
        );
        if (captured) {
          isPaid = true;
          capturedPaymentId = captured.id || capturedPaymentId;
        }
      } catch (rzpErr) {
        console.error("Razorpay fetchPayments check failed:", rzpErr.message);
      }
    }

    if (!isPaid) {
      return res.json({
        success: false,
        status: existingOrder.status || "PENDING",
        orderNumber: existingOrder.orderNumber,
      });
    }

    const note = await Note.findById(existingOrder.noteId).select("+b2FileKey");
    if (!note) {
      return res.status(404).json({ error: "Associated note file was not found." });
    }

    const updatedOrder = await Order.findOneAndUpdate(
      { _id: existingOrder._id },
      {
        $set: {
          status: "PAID",
          ...(capturedPaymentId ? { razorpayPaymentId: capturedPaymentId } : {}),
        },
        $inc: { downloadCount: 1 },
      },
      { new: true }
    );

    const [viewUrl, invoiceResult] = await Promise.all([
      createPresignedPdfUrl(note.b2FileKey, note.slug || note.title),
      sendInvoiceOnce(updatedOrder._id, note),
    ]);

    return res.json({
      success: true,
      status: "PAID",
      orderNumber: updatedOrder.orderNumber,
      noteTitle: note.title,
      fileFormat: note.fileFormat || "pdf",
      amountInr: updatedOrder.amountInr,
      buyerEmail: updatedOrder.buyerEmail,
      viewUrl,
      expiresInSeconds: PRESIGN_EXPIRY_SECONDS,
      viewCount: updatedOrder.downloadCount,
      unlimitedViews: true,
      watermark: buildWatermarkMeta(updatedOrder),
      invoiceSent: Boolean(invoiceResult?.sent),
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/orders/webhook
 * Backup Razorpay webhook handler for payment.captured and payment.failed events.
 */
router.post("/webhook", async (req, res, next) => {
  try {
    const signature = req.headers["x-razorpay-signature"];
    const rawBody = req.rawBody;

    if (!verifyWebhookSignature(rawBody, signature)) {
      return res.status(400).json({ error: "Invalid webhook signature." });
    }

    const event = req.body;
    const paymentEntity = event?.payload?.payment?.entity;

    if (event?.event === "payment.captured" && paymentEntity?.order_id) {
      const targetOrder = await Order.findOne({ razorpayOrderId: paymentEntity.order_id });
      if (targetOrder) {
        const expectedPaise = Math.round(Number(targetOrder.amountInr) * 100);
        const paidPaise = Number(paymentEntity.amount || 0);
        const currency = String(paymentEntity.currency || "INR").toUpperCase();
        if (paidPaise >= expectedPaise && currency === "INR") {
          const paidOrder = await Order.findOneAndUpdate(
            { _id: targetOrder._id },
            {
              $set: {
                status: "PAID",
                razorpayPaymentId: paymentEntity.id,
              },
            },
            { new: true }
          );
          if (paidOrder) {
            await sendInvoiceOnce(paidOrder._id);
          }
        }
      }
    } else if (event?.event === "payment.failed" && paymentEntity?.order_id) {
      await Order.findOneAndUpdate(
        { razorpayOrderId: paymentEntity.order_id, status: "PENDING" },
        {
          $set: {
            status: "FAILED",
            razorpayPaymentId: paymentEntity.id,
          },
        }
      );
    }

    return res.json({ received: true });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/orders/recover
 * Re-open purchased notes verifying orderNumber + buyerEmail/buyerPhone,
 * plus Google account ownership when Google Sign-In is enabled (anti-piracy lock).
 */
router.post("/recover", recoverOrderLimiter, async (req, res, next) => {
  try {
    const { orderNumber, identifier, buyerEmail, buyerPhone, googleCredential } = req.body || {};

    let googleUser = null;
    if (isGoogleAuthEnabled()) {
      try {
        googleUser = await verifyGoogleIdToken(googleCredential);
      } catch (authErr) {
        return res.status(authErr.statusCode || 401).json({ error: authErr.message });
      }
    }

    const rawContact =
      [identifier, buyerEmail, buyerPhone].find(
        (v) => typeof v === "string" && v.trim().length > 0
      ) || (googleUser ? googleUser.email : "");
    if (typeof orderNumber !== "string" || typeof rawContact !== "string") {
      return res.status(400).json({
        error: "Please enter a valid Order ID and Email or Phone number.",
      });
    }

    const cleanOrderNumber = orderNumber.trim().toUpperCase().slice(0, 40);
    const contactInput = rawContact.trim().slice(0, 160);

    if (!cleanOrderNumber || !contactInput) {
      return res.status(400).json({
        error: "Please enter both your Order ID and Email or Phone number.",
      });
    }

    const order = await Order.findOne({ orderNumber: cleanOrderNumber });
    if (!order) {
      return res.status(404).json({
        error: "No matching order found. Please check your Order ID and Email/Phone.",
      });
    }

    const lowerContact = contactInput.toLowerCase();
    const contactDigits = normalizePhoneDigits(contactInput);
    const storedDigits = normalizePhoneDigits(order.buyerPhone);

    const emailMatches = order.buyerEmail === lowerContact;
    const phoneMatches =
      contactDigits.length >= 10 &&
      (storedDigits === contactDigits ||
        storedDigits.slice(-10) === contactDigits.slice(-10));

    if (!emailMatches && !phoneMatches) {
      return res.status(404).json({
        error: "No matching order found. Please check your Order ID and Email/Phone.",
      });
    }

    if (order.status !== "PAID") {
      return res.status(400).json({
        error: "Payment for this order is not completed yet.",
      });
    }

    if (googleUser) {
      const subMatches = order.googleSub && order.googleSub === googleUser.sub;
      const emailOwnerMatches = order.buyerEmail === googleUser.email;
      if (order.googleSub) {
        if (!subMatches) {
          return res.status(403).json({
            error: `This Order ID is locked to ${maskEmailHint(
              order.buyerEmail
            )}. Please sign in with the exact Google account used when purchasing.`,
          });
        }
      } else if (!emailOwnerMatches) {
        return res.status(403).json({
          error: `Please sign in with the Google account (${maskEmailHint(
            order.buyerEmail
          )}) linked to this order.`,
        });
      }
    }

    const updatedOrder = await Order.findOneAndUpdate(
      {
        _id: order._id,
        status: "PAID",
      },
      { $inc: { downloadCount: 1 } },
      { new: true }
    );

    if (!updatedOrder) {
      return res.status(404).json({ error: "Paid order was not found." });
    }

    const note = await Note.findById(updatedOrder.noteId).select("+b2FileKey");
    if (!note) {
      return res.status(404).json({ error: "Associated PDF note was not found." });
    }

    const [viewUrl, invoiceResult] = await Promise.all([
      createPresignedPdfUrl(note.b2FileKey, note.slug || note.title),
      sendInvoiceOnce(updatedOrder._id, note),
    ]);

    return res.json({
      success: true,
      orderNumber: updatedOrder.orderNumber,
      noteTitle: note.title,
      fileFormat: note.fileFormat || "pdf",
      viewUrl,
      expiresInSeconds: PRESIGN_EXPIRY_SECONDS,
      viewCount: updatedOrder.downloadCount,
      unlimitedViews: true,
      watermark: buildWatermarkMeta(updatedOrder),
      invoiceSent: Boolean(invoiceResult?.sent),
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/orders/find
 * Allows buyers who forgot their Order ID to look up paid orders using verified Google/Email and Phone.
 */
router.post("/find", recoverOrderLimiter, async (req, res, next) => {
  try {
    const { buyerEmail, buyerPhone, googleCredential } = req.body || {};

    let googleUser = null;
    if (isGoogleAuthEnabled()) {
      try {
        googleUser = await verifyGoogleIdToken(googleCredential);
      } catch (authErr) {
        return res.status(authErr.statusCode || 401).json({ error: authErr.message });
      }
    }

    const rawEmail = googleUser ? googleUser.email : buyerEmail;
    if (typeof rawEmail !== "string" || typeof buyerPhone !== "string") {
      return res.status(400).json({
        error: "Please enter both the Email address and 10-digit Phone number used at checkout.",
      });
    }
    const cleanEmail = rawEmail.trim().toLowerCase().slice(0, 160);
    const phoneDigits = normalizePhoneDigits(buyerPhone);

    if (!isValidEmail(cleanEmail) || phoneDigits.length < 10) {
      return res.status(400).json({
        error: "Please enter both the Email address and 10-digit Phone number used at checkout.",
      });
    }

    const queryFilter = googleUser
      ? {
          status: "PAID",
          $or: [{ googleSub: googleUser.sub }, { buyerEmail: cleanEmail }],
        }
      : {
          buyerEmail: cleanEmail,
          status: "PAID",
        };

    const candidates = await Order.find(queryFilter)
      .populate("noteId", "title subject semesterOrExam")
      .sort({ createdAt: -1 })
      .lean();

    const matched = candidates
      .filter((order) => {
        const storedDigits = normalizePhoneDigits(order.buyerPhone);
        return (
          storedDigits === phoneDigits ||
          (storedDigits.length >= 10 &&
            storedDigits.slice(-10) === phoneDigits.slice(-10))
        );
      })
      .map((order) => ({
        orderNumber: order.orderNumber,
        noteTitle: order.noteId?.title || "Nursing PDF Notes",
        subject: order.noteId?.subject || "",
        semesterOrExam: order.noteId?.semesterOrExam || "",
        amountInr: order.amountInr,
        viewCount: order.downloadCount,
        unlimitedViews: true,
        createdAt: order.createdAt,
      }));

    if (matched.length === 0) {
      return res.status(404).json({
        error: "No paid orders found matching both that Email and Phone number.",
      });
    }

    return res.json({ orders: matched });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
