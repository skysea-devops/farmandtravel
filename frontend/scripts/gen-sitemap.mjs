// Build sonrası sitemap üreticisi. Yayınlı blog ve akademi slug'larını public
// API'den çeker ve dist/sitemap.xml'i hreflang ile yazar (TR topraklayeniden.com /
// EN reconnectwithsoil.com — aynı path, iki domain, birbirinin dil alternatifi).
// Best-effort: API'ye ulaşılamazsa yalnızca statik rotalarla yazar, build'i KIRMAZ.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function apiUrl() {
  if (process.env.VITE_API_URL) return process.env.VITE_API_URL.trim();
  try {
    const m = readFileSync(resolve(root, ".env.production"), "utf8").match(/^VITE_API_URL=(.+)$/m);
    if (m) return m[1].trim();
  } catch { /* yok say */ }
  return "";
}

const TR = "https://topraklayeniden.com";
const EN = "https://reconnectwithsoil.com";
const STATIC = ["/", "/hakkimizda", "/kesfet", "/aktiviteler", "/blog", "/akademi", "/kurallar", "/kosullar", "/gizlilik", "/guvenlik"];

async function fetchSlugs(path) {
  const base = apiUrl();
  if (!base) return [];
  try {
    const r = await fetch(base + path, { headers: { "x-lang": "tr" } });
    if (!r.ok) return [];
    const data = await r.json();
    const arr = Array.isArray(data) ? data : (data.items ?? []);
    return arr.filter((x) => x && x.slug).map((x) => ({ slug: String(x.slug), date: x.date ?? null }));
  } catch { return []; }
}

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function entry(path, lastmod) {
  const alts = [
    `    <xhtml:link rel="alternate" hreflang="tr" href="${esc(TR + path)}"/>`,
    `    <xhtml:link rel="alternate" hreflang="en" href="${esc(EN + path)}"/>`,
    `    <xhtml:link rel="alternate" hreflang="x-default" href="${esc(TR + path)}"/>`,
  ].join("\n");
  let lm = "";
  if (lastmod) {
    const d = new Date(lastmod);
    if (!isNaN(d)) lm = `\n    <lastmod>${d.toISOString().slice(0, 10)}</lastmod>`;
  }
  return [TR, EN].map((b) => `  <url>\n    <loc>${esc(b + path)}</loc>${lm}\n${alts}\n  </url>`).join("\n");
}

const [blog, academy] = await Promise.all([fetchSlugs("/blog"), fetchSlugs("/academy")]);
const paths = [
  ...STATIC.map((p) => ({ path: p, date: null })),
  ...blog.map((b) => ({ path: `/blog/${b.slug}`, date: b.date })),
  ...academy.map((a) => ({ path: `/akademi/${a.slug}`, date: a.date })),
];

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${paths.map((p) => entry(p.path, p.date)).join("\n")}
</urlset>
`;

if (!existsSync(resolve(root, "dist"))) {
  console.warn("[sitemap] dist yok, atlanıyor");
  process.exit(0);
}
writeFileSync(resolve(root, "dist", "sitemap.xml"), xml);
console.log(`[sitemap] ${paths.length} URL (${blog.length} blog, ${academy.length} akademi) -> dist/sitemap.xml`);
