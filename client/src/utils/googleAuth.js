const GOOGLE_SESSION_KEY = "sneha_google_id_credential_v1";

let cachedConfigPromise = null;
let cachedGsiPromise = null;

export function decodeGoogleJwtPayload(token) {
  try {
    if (typeof token !== "string") return null;
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const pad = (4 - (base64.length % 4)) % 4;
    const jsonStr = atob(base64 + "=".repeat(pad));
    return JSON.parse(jsonStr);
  } catch {
    return null;
  }
}

export function getSavedGoogleSession() {
  try {
    const token = sessionStorage.getItem(GOOGLE_SESSION_KEY);
    if (!token) return null;
    const payload = decodeGoogleJwtPayload(token);
    const nowSec = Math.floor(Date.now() / 1000);
    if (!payload?.email || !payload?.sub || !payload?.exp || Number(payload.exp) <= nowSec + 60) {
      sessionStorage.removeItem(GOOGLE_SESSION_KEY);
      return null;
    }
    return {
      credential: token,
      email: String(payload.email).trim().toLowerCase(),
      name: String(payload.name || "").trim(),
      picture: String(payload.picture || "").trim(),
      sub: String(payload.sub).trim(),
      exp: Number(payload.exp),
    };
  } catch {
    return null;
  }
}

export function saveGoogleCredential(credential) {
  try {
    if (typeof credential !== "string" || !credential.trim()) return null;
    sessionStorage.setItem(GOOGLE_SESSION_KEY, credential.trim());
    return getSavedGoogleSession();
  } catch {
    const payload = decodeGoogleJwtPayload(credential);
    if (!payload?.email) return null;
    return {
      credential: credential.trim(),
      email: String(payload.email).trim().toLowerCase(),
      name: String(payload.name || "").trim(),
      picture: String(payload.picture || "").trim(),
      sub: String(payload.sub || "").trim(),
      exp: Number(payload.exp || 0),
    };
  }
}

export function clearSavedGoogleCredential() {
  try {
    sessionStorage.removeItem(GOOGLE_SESSION_KEY);
  } catch {
    // Ignore sessionStorage restrictions
  }
}

export async function fetchGoogleAuthConfig() {
  const buildClientId = String(import.meta.env.VITE_GOOGLE_CLIENT_ID || "").trim();
  if (buildClientId) {
    return { googleAuthEnabled: true, googleClientId: buildClientId };
  }

  if (!cachedConfigPromise) {
    cachedConfigPromise = fetch("/api/orders/auth-config")
      .then(async (res) => {
        if (!res.ok) return { googleAuthEnabled: false, googleClientId: "" };
        const data = await res.json();
        return {
          googleAuthEnabled: Boolean(data?.googleAuthEnabled && data?.googleClientId),
          googleClientId: String(data?.googleClientId || "").trim(),
        };
      })
      .catch(() => ({ googleAuthEnabled: false, googleClientId: "" }));
  }
  return cachedConfigPromise;
}

export function loadGoogleIdentityScript() {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.google?.accounts?.id) return Promise.resolve(true);

  if (!cachedGsiPromise) {
    cachedGsiPromise = new Promise((resolve) => {
      const existing = document.querySelector('script[src*="accounts.google.com/gsi/client"]');
      if (existing) {
        existing.addEventListener("load", () => resolve(Boolean(window.google?.accounts?.id)), {
          once: true,
        });
        existing.addEventListener("error", () => resolve(false), { once: true });
        return;
      }

      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
      script.onload = () => resolve(Boolean(window.google?.accounts?.id));
      script.onerror = () => {
        cachedGsiPromise = null;
        resolve(false);
      };
      document.head.appendChild(script);
    });
  }

  return cachedGsiPromise;
}

export function detectInAppBrowser() {
  if (typeof navigator === "undefined") return { isInApp: false, appName: "", isAndroid: false };
  const ua = navigator.userAgent || "";
  const isAndroid = /Android/i.test(ua);

  if (/Instagram/i.test(ua)) return { isInApp: true, appName: "Instagram", isAndroid };
  if (/FBAN|FBAV|FB_IAB/i.test(ua)) return { isInApp: true, appName: "Facebook", isAndroid };
  if (/Telegram/i.test(ua)) return { isInApp: true, appName: "Telegram", isAndroid };
  if (/Snapchat/i.test(ua)) return { isInApp: true, appName: "Snapchat", isAndroid };
  if (/Twitter/i.test(ua)) return { isInApp: true, appName: "X / Twitter", isAndroid };
  if (isAndroid && /; wv\)/i.test(ua)) {
    return { isInApp: true, appName: "an in-app browser", isAndroid: true };
  }

  return { isInApp: false, appName: "", isAndroid };
}
