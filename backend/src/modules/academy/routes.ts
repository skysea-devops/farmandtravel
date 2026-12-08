import { Hono } from "hono";
import { z } from "zod";
import { auth, currentUser, requireAdmin } from "../../shared/http/auth.js";
import { query } from "../../shared/db/pool.js";
import { safeUrl } from "../../shared/media/s3.js";
import { Forbidden, NotFound } from "../../shared/errors/index.js";
import { reqLang } from "../../shared/http/lang.js";
import { translateFields } from "../../shared/text/translate.js";

export const academyRoutes = new Hono();

interface Row {
  id: string; slug: string; title: string; description: string | null; youtube_id: string;
  topic: string | null; duration: string | null; presenter: string | null; cover_key: string | null;
  status: string; published_at: string | null; created_at: string;
}

async function toDto(r: Row) {
  return {
    id: r.id, slug: r.slug, title: r.title, description: r.description,
    youtubeId: r.youtube_id,
    thumb: `https://i.ytimg.com/vi/${r.youtube_id}/hqdefault.jpg`,
    cover: r.cover_key ? await safeUrl(r.cover_key) : null,
    topic: r.topic, duration: r.duration, presenter: r.presenter, status: r.status,
    date: r.published_at ?? r.created_at,
  };
}

const COLS = "id, slug, title, description, youtube_id, topic, duration, presenter, cover_key, status, published_at, created_at";

function slugify(s: string): string {
  const base = s.toLowerCase()
    .replace(/ı/g, "i").replace(/ş/g, "s").replace(/ğ/g, "g").replace(/ü/g, "u").replace(/ö/g, "o").replace(/ç/g, "c")
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 80);
  return base || "video";
}

// Bir YouTube URL'si ya da ham id'den 11 karakterlik video id'sini çıkar.
function ytId(input: string): string | null {
  const s = input.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
  const m = s.match(/(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/|\/live\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1]! : null;
}

function localizeBrand<T extends Record<string, unknown>>(rows: T[], fields: readonly (keyof T)[], lang: string): void {
  if (lang !== "en") return;
  for (const r of rows) {
    for (const f of fields) {
      const v = r[f];
      if (typeof v === "string") (r as Record<string, unknown>)[f as string] = v.replace(/Toprakla Yeniden/g, "Reconnect with Soil");
    }
  }
}

// ---------- PUBLIC ----------
const limitSchema = z.coerce.number().int().min(1).max(60).catch(40);
const offsetSchema = z.coerce.number().int().min(0).catch(0);

academyRoutes.get("/academy", async (c) => {
  const limit = limitSchema.parse(c.req.query("limit"));
  const offset = offsetSchema.parse(c.req.query("offset"));
  const [rows, count] = await Promise.all([
    query<Row>(`SELECT ${COLS} FROM academy_videos WHERE status='published' ORDER BY published_at DESC NULLS LAST LIMIT $1 OFFSET $2`, [limit, offset]),
    query<{ n: string }>("SELECT count(*)::int AS n FROM academy_videos WHERE status='published'"),
  ]);
  const items = await Promise.all(rows.rows.map((r) => toDto(r)));
  const lang = reqLang(c);
  await translateFields(items, ["title", "description", "topic"], lang);
  localizeBrand(items, ["title", "description"], lang);
  return c.json({ items, total: Number(count.rows[0]?.n ?? 0) });
});

academyRoutes.get("/academy/:slug", async (c) => {
  const r = await query<Row>(`SELECT ${COLS} FROM academy_videos WHERE slug=$1 AND status='published'`, [c.req.param("slug")]);
  const row = r.rows[0];
  if (!row) throw NotFound("Video bulunamadı");
  const dto = await toDto(row);
  const lang = reqLang(c);
  await translateFields([dto], ["title", "description", "topic"], lang);
  localizeBrand([dto], ["title", "description"], lang);
  return c.json(dto);
});

// ---------- ADMIN ----------
academyRoutes.get("/admin/academy", auth, requireAdmin, async (c) => {
  const r = await query<Row>(`SELECT ${COLS} FROM academy_videos ORDER BY created_at DESC`, []);
  return c.json({ items: await Promise.all(r.rows.map((r) => toDto(r))) });
});

academyRoutes.get("/admin/academy/:id", auth, requireAdmin, async (c) => {
  const r = await query<Row>(`SELECT ${COLS} FROM academy_videos WHERE id=$1`, [c.req.param("id")]);
  const row = r.rows[0];
  if (!row) throw NotFound("Video bulunamadı");
  return c.json(await toDto(row));
});

const createSchema = z.object({
  title: z.string().min(3).max(200),
  slug: z.string().max(90).optional(),
  description: z.string().max(2000).optional(),
  youtube: z.string().min(5).max(300),  // URL ya da ham id
  topic: z.string().max(80).optional(),
  duration: z.string().max(20).optional(),
  presenter: z.string().max(120).optional(),
  coverKey: z.string().max(300).optional(),
  status: z.enum(["draft", "published"]).optional(),
});

academyRoutes.post("/admin/academy", auth, requireAdmin, async (c) => {
  const { memberId } = currentUser(c);
  const b = createSchema.parse(await c.req.json());
  if (b.coverKey && !b.coverKey.startsWith(`gallery/${memberId}/`)) throw Forbidden("Bu dosya sana ait değil");
  const vid = ytId(b.youtube);
  if (!vid) return c.json({ error: "bad_youtube", message: "Geçerli bir YouTube linki ya da video id'si gir." }, 400);
  let slug = slugify(b.slug || b.title);
  const ex = await query<{ slug: string }>("SELECT slug FROM academy_videos WHERE slug=$1 OR slug LIKE $2", [slug, `${slug}-%`]);
  if (ex.rows.some((r) => r.slug === slug)) slug = `${slug}-${(ex.rowCount ?? 0) + 1}`;
  const status = b.status ?? "draft";
  const publishedAt = status === "published" ? new Date().toISOString() : null;
  const r = await query<Row>(
    `INSERT INTO academy_videos (slug, title, description, youtube_id, topic, duration, presenter, cover_key, status, published_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING ${COLS}`,
    [slug, b.title, b.description ?? null, vid, b.topic ?? null, b.duration ?? null, b.presenter ?? null, b.coverKey ?? null, status, publishedAt],
  );
  return c.json(await toDto(r.rows[0]!));
});

const editSchema = z.object({
  title: z.string().min(3).max(200).optional(),
  description: z.string().max(2000).nullable().optional(),
  youtube: z.string().min(5).max(300).optional(),
  topic: z.string().max(80).nullable().optional(),
  duration: z.string().max(20).nullable().optional(),
  presenter: z.string().max(120).nullable().optional(),
  coverKey: z.string().max(300).nullable().optional(),
  status: z.enum(["draft", "published"]).optional(),
});
const EDIT_COL: Record<string, string> = {
  title: "title", description: "description", topic: "topic", duration: "duration",
  presenter: "presenter", coverKey: "cover_key", status: "status",
};

academyRoutes.patch("/admin/academy/:id", auth, requireAdmin, async (c) => {
  const { memberId } = currentUser(c);
  const b = editSchema.parse(await c.req.json());
  if (b.coverKey && !b.coverKey.startsWith(`gallery/${memberId}/`)) throw Forbidden("Bu dosya sana ait değil");
  const sets: string[] = []; const vals: unknown[] = [];
  for (const [k, col] of Object.entries(EDIT_COL)) {
    if (k in b) { vals.push((b as Record<string, unknown>)[k] ?? null); sets.push(`${col}=$${vals.length}`); }
  }
  if (b.youtube !== undefined) {
    const vid = ytId(b.youtube);
    if (!vid) return c.json({ error: "bad_youtube", message: "Geçerli bir YouTube linki ya da video id'si gir." }, 400);
    vals.push(vid); sets.push(`youtube_id=$${vals.length}`);
  }
  if (b.status === "published") { vals.push(new Date().toISOString()); sets.push(`published_at=COALESCE(published_at, $${vals.length})`); }
  if (!sets.length) return c.json({ error: "no_fields", message: "Güncellenecek alan yok." }, 400);
  sets.push("updated_at=now()");
  vals.push(c.req.param("id"));
  const r = await query<Row>(`UPDATE academy_videos SET ${sets.join(", ")} WHERE id=$${vals.length} RETURNING ${COLS}`, vals);
  if (!r.rowCount) throw NotFound("Video bulunamadı");
  return c.json(await toDto(r.rows[0]!));
});

academyRoutes.delete("/admin/academy/:id", auth, requireAdmin, async (c) => {
  const r = await query("DELETE FROM academy_videos WHERE id=$1", [c.req.param("id")]);
  if (!r.rowCount) throw NotFound("Video bulunamadı");
  return c.json({ ok: true });
});
