const DEFAULT_INDEXNOW_KEY = "sneha2026indexnow8f4c1a9b3e7d5021";

function resolveCustomProductionUrl() {
  const fromSite = String(process.env.SITE_URL || "").trim().replace(/\/+$/, "");
  if (/^https:\/\//i.test(fromSite) && !fromSite.includes("vercel.app") && !fromSite.includes("localhost")) {
    return fromSite;
  }
  const clientList = String(process.env.CLIENT_URL || "")
    .split(",")
    .map((s) => s.trim().replace(/\/+$/, ""))
    .filter((u) => /^https:\/\//i.test(u));
  return (
    clientList.find((u) => !u.includes("vercel.app") && !u.includes("localhost")) ||
    ""
  );
}

/**
 * Notify Bing / DuckDuckGo / Yandex via IndexNow whenever an admin creates,
 * updates, or removes a note so search engines refresh without waiting for a full recrawl.
 */
async function notifyIndexNowForNote(slug) {
  const siteUrl = resolveCustomProductionUrl();
  if (!siteUrl || !slug) return { skipped: true };

  const key = String(process.env.INDEXNOW_KEY || DEFAULT_INDEXNOW_KEY).trim();
  if (!key) return { skipped: true };

  const host = new URL(siteUrl).hostname;
  const noteUrl = `${siteUrl}/note/${encodeURIComponent(slug)}`;
  const sitemapUrl = `${siteUrl}/sitemap.xml`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1500);
  try {
    const res = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        host,
        key,
        keyLocation: `${siteUrl}/${key}.txt`,
        urlList: [noteUrl, sitemapUrl],
      }),
      signal: controller.signal,
    });
    return { ok: res.ok, status: res.status };
  } catch (err) {
    return { ok: false, error: err.message };
  } finally {
    clearTimeout(timer);
  }
}

module.exports = { notifyIndexNowForNote };
