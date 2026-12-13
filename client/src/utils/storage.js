const STORAGE_KEY = "sneha_nursing_recent_orders_v1";
const PENDING_ORDER_KEY = "sneha_nursing_pending_checkout_v1";
const PENDING_TTL_MS = 30 * 60 * 1000;

export function getSavedOrders() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function savePendingOrder(pending) {
  try {
    localStorage.setItem(
      PENDING_ORDER_KEY,
      JSON.stringify({ ...pending, savedAt: Date.now() })
    );
  } catch {
    // Ignore storage quota / private mode restrictions
  }
}

export function getPendingOrder() {
  try {
    const raw = localStorage.getItem(PENDING_ORDER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.orderNumber || !parsed.razorpayOrderId) return null;
    if (Date.now() - Number(parsed.savedAt || 0) > PENDING_TTL_MS) {
      localStorage.removeItem(PENDING_ORDER_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearPendingOrder() {
  try {
    localStorage.removeItem(PENDING_ORDER_KEY);
  } catch {
    // Ignore storage restrictions
  }
}

export function saveOrderToLocal(orderEntry) {
  try {
    const existing = getSavedOrders().filter(
      (item) => item.orderNumber !== orderEntry.orderNumber
    );
    const updated = [orderEntry, ...existing].slice(0, 10);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota / private mode restrictions
  }
}

export function triggerBrowserDownload(url) {
  if (!url || !isSafeHttpUrl(url)) return;
  const link = document.createElement("a");
  link.href = url;
  link.rel = "noopener noreferrer";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function isSafeHttpUrl(url) {
  if (!url || typeof url !== "string") return false;
  const trimmed = url.trim();
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  return /^https?:\/\//i.test(trimmed);
}

export async function parseJsonSafe(res) {
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return {
      error: `Server returned an unexpected response (HTTP ${res.status}). Please try again.`,
    };
  }
}
