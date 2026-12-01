import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { seedContent, seedAdminDefaults, CATEGORIES } from './seed.js';

const DATA_DIR = path.join(process.cwd(), 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

export const db = new DatabaseSync(path.join(DATA_DIR, 'toolatlas.db'));

db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
db.exec(`
  CREATE TABLE IF NOT EXISTS tags (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    description TEXT DEFAULT '',
    icon TEXT DEFAULT '🏷️',
    color TEXT DEFAULT '#6366f1',
    sort_order INTEGER DEFAULT 0,
    is_active INTEGER DEFAULT 1,
    created_at TEXT,
    updated_at TEXT
  );
  CREATE TABLE IF NOT EXISTS tools (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    tagline TEXT DEFAULT '',
    description TEXT DEFAULT '',
    category TEXT DEFAULT '其他',
    pricing TEXT DEFAULT 'freemium',
    platforms TEXT DEFAULT '[]',
    url TEXT DEFAULT '',
    use_cases TEXT DEFAULT '[]',
    pros TEXT DEFAULT '[]',
    cons TEXT DEFAULT '[]',
    alternatives TEXT DEFAULT '[]',
    difficulty TEXT DEFAULT 'beginner',
    rating REAL DEFAULT 4.5,
    popularity INTEGER DEFAULT 50,
    featured INTEGER DEFAULT 0,
    status TEXT DEFAULT 'published',
    source TEXT DEFAULT 'manual',
    views INTEGER DEFAULT 0,
    created_at TEXT,
    updated_at TEXT
  );
  CREATE TABLE IF NOT EXISTS tool_tags (
    tool_id INTEGER NOT NULL REFERENCES tools(id) ON DELETE CASCADE,
    tag_id INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
    PRIMARY KEY (tool_id, tag_id)
  );
  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT
  );
  CREATE TABLE IF NOT EXISTS generation_jobs (
    id TEXT PRIMARY KEY,
    mode TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'queued',
    model TEXT,
    requested INTEGER DEFAULT 0,
    total_batches INTEGER DEFAULT 0,
    completed_batches INTEGER DEFAULT 0,
    failed_batches INTEGER DEFAULT 0,
    created_count INTEGER DEFAULT 0,
    updated_count INTEGER DEFAULT 0,
    skipped_count INTEGER DEFAULT 0,
    prompt TEXT DEFAULT '',
    options TEXT DEFAULT '{}',
    error TEXT DEFAULT '',
    created_at TEXT,
    started_at TEXT,
    finished_at TEXT
  );
  CREATE TABLE IF NOT EXISTS job_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    job_id TEXT NOT NULL REFERENCES generation_jobs(id) ON DELETE CASCADE,
    level TEXT DEFAULT 'info',
    message TEXT NOT NULL,
    created_at TEXT
  );
  CREATE INDEX IF NOT EXISTS idx_tools_status ON tools(status);
  CREATE INDEX IF NOT EXISTS idx_tools_category ON tools(category);
  CREATE INDEX IF NOT EXISTS idx_tools_updated ON tools(updated_at);
  CREATE INDEX IF NOT EXISTS idx_tool_tags_tag ON tool_tags(tag_id);
  CREATE INDEX IF NOT EXISTS idx_job_logs_job ON job_logs(job_id, id);
`);

seedAdminDefaults(db);

if (!getSetting('secret')) {
  setSetting('secret', (await import('node:crypto')).randomBytes(32).toString('hex'));
}

seedContent(db);

const nowIso = () => new Date().toISOString();

export function getSetting(key, fallback = '') {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
  return row ? row.value : fallback;
}

export function setSetting(key, value) {
  db.prepare(
    `INSERT INTO settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`
  ).run(key, String(value ?? ''));
}

export function getSettings(keys) {
  const out = {};
  const rows = db.prepare('SELECT key, value FROM settings').all();
  for (const row of rows) out[row.key] = row.value;
  if (keys) return Object.fromEntries(keys.map((k) => [k, out[k] ?? '']));
  return out;
}

function parseArray(value) {
  if (Array.isArray(value)) return value.filter((v) => typeof v === 'string' && v.trim()).map((v) => v.trim());
  if (typeof value !== 'string' || !value.trim()) return [];
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed.filter(Boolean).map((v) => String(v).trim());
  } catch { /* fall through */ }
  return value.split(/[\n,、;；]+/).map((v) => v.trim()).filter(Boolean);
}

function publicTag(row) {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    icon: row.icon,
    color: row.color,
    description: row.description,
  };
}

export function getAllTags({ activeOnly = true } = {}) {
  const rows = db
    .prepare(
      `SELECT t.*,
        (SELECT COUNT(*) FROM tool_tags tt JOIN tools x ON x.id = tt.tool_id
          WHERE tt.tag_id = t.id AND x.status = 'published') AS tool_count
       FROM tags t ${activeOnly ? 'WHERE t.is_active = 1' : ''}
       ORDER BY t.sort_order ASC, t.name ASC`
    )
    .all();
  return rows.map((r) => ({ ...publicTag(r), toolCount: r.tool_count, sortOrder: r.sort_order, isActive: !!r.is_active }));
}

function tagsForTools(toolIds) {
  if (!toolIds.length) return new Map();
  const placeholders = toolIds.map(() => '?').join(',');
  const rows = db
    .prepare(
      `SELECT tt.tool_id, t.id, t.slug, t.name, t.icon, t.color, t.description
       FROM tool_tags tt JOIN tags t ON t.id = tt.tag_id
       WHERE tt.tool_id IN (${placeholders})
       ORDER BY t.sort_order ASC`
    )
    .all(...toolIds);
  const map = new Map();
  for (const row of rows) {
    const list = map.get(row.tool_id) || [];
    list.push(publicTag(row));
    map.set(row.tool_id, list);
  }
  return map;
}

export function hydrateTool(row, tags) {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    tagline: row.tagline,
    description: row.description,
    category: row.category,
    pricing: row.pricing,
    platforms: parseArray(row.platforms),
    url: row.url,
    useCases: parseArray(row.use_cases),
    pros: parseArray(row.pros),
    cons: parseArray(row.cons),
    alternatives: parseArray(row.alternatives),
    difficulty: row.difficulty,
    rating: Number(row.rating),
    popularity: Number(row.popularity),
    featured: !!row.featured,
    status: row.status,
    source: row.source,
    views: Number(row.views || 0),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    tags: tags || [],
  };
}

export function getAllTools({ status = 'published' } = {}) {
  const rows = status === 'all'
    ? db.prepare('SELECT * FROM tools ORDER BY popularity DESC, rating DESC').all()
    : db.prepare('SELECT * FROM tools WHERE status = ? ORDER BY popularity DESC, rating DESC').all(status);
  const map = tagsForTools(rows.map((r) => r.id));
  return rows.map((r) => hydrateTool(r, map.get(r.id) || []));
}

export function getToolById(id) {
  const row = db.prepare('SELECT * FROM tools WHERE id = ?').get(id);
  if (!row) return null;
  const map = tagsForTools([row.id]);
  return hydrateTool(row, map.get(row.id) || []);
}

export function getToolBySlug(slug, { incrementViews = false } = {}) {
  const row = db.prepare('SELECT * FROM tools WHERE slug = ?').get(slug);
  if (!row) return null;
  if (incrementViews) db.prepare('UPDATE tools SET views = views + 1 WHERE id = ?').run(row.id);
  const map = tagsForTools([row.id]);
  const tool = hydrateTool(row, map.get(row.id) || []);
  if (incrementViews) tool.views += 1;
  return tool;
}

export function slugify(input) {
  const ascii = String(input || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-')
    .slice(0, 64);
  return ascii;
}

function uniqueSlug(base, excludeId = null) {
  let baseSlug = base || `tool-${Date.now().toString(36)}`;
  let slug = baseSlug;
  let n = 2;
  while (true) {
    const row = db.prepare('SELECT id FROM tools WHERE slug = ?').get(slug);
    if (!row || row.id === excludeId) return slug;
    slug = `${baseSlug}-${n++}`;
  }
}

const PRICING = new Set(['free', 'freemium', 'paid', 'enterprise']);
const DIFFICULTY = new Set(['beginner', 'intermediate', 'advanced']);
const STATUS = new Set(['published', 'draft']);

function normalizeToolInput(data, { isUpdate = false } = {}) {
  const name = String(data.name || '').trim();
  if (!name) {
    const err = new Error('工具名稱為必填');
    err.status = 400;
    throw err;
  }
  const category = CATEGORIES.includes(data.category) ? data.category : '其他';
  const pricing = PRICING.has(data.pricing) ? data.pricing : 'freemium';
  const difficulty = DIFFICULTY.has(data.difficulty) ? data.difficulty : 'beginner';
  const status = STATUS.has(data.status) ? data.status : 'published';
  const rating = Math.min(5, Math.max(0, Number(data.rating) || 4.5));
  const popularity = Math.min(100, Math.max(0, Math.round(Number(data.popularity) || 50)));
  return {
    name,
    slug: slugify(data.slug) || slugify(name),
    tagline: String(data.tagline || '').trim().slice(0, 160),
    description: String(data.description || '').trim().slice(0, 4000),
    category,
    pricing,
    platforms: parseArray(data.platforms),
    url: String(data.url || '').trim().slice(0, 500),
    useCases: parseArray(data.useCases ?? data.use_cases),
    pros: parseArray(data.pros),
    cons: parseArray(data.cons),
    alternatives: parseArray(data.alternatives),
    difficulty,
    rating,
    popularity,
    featured: data.featured ? 1 : 0,
    status,
    tagSlugs: parseArray(data.tags),
    source: String(data.source || (isUpdate ? 'manual' : 'manual')).slice(0, 20),
  };
}

export function createTool(data) {
  const t = normalizeToolInput(data);
  if (!t.name) {
    const err = new Error('工具名稱為必填');
    err.status = 400;
    throw err;
  }
  const ts = nowIso();
  const slug = uniqueSlug(t.slug);
  const info = db
    .prepare(
      `INSERT INTO tools
        (slug, name, tagline, description, category, pricing, platforms, url, use_cases, pros, cons, alternatives,
         difficulty, rating, popularity, featured, status, source, views, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`
    )
    .run(
      slug, t.name, t.tagline, t.description, t.category, t.pricing, JSON.stringify(t.platforms), t.url,
      JSON.stringify(t.useCases), JSON.stringify(t.pros), JSON.stringify(t.cons), JSON.stringify(t.alternatives),
      t.difficulty, t.rating, t.popularity, t.featured, t.status, t.source, ts, ts
    );
  const id = Number(info.lastInsertRowid);
  syncTags(id, t.tagSlugs);
  return getToolById(id);
}

export function updateTool(id, data) {
  const existing = db.prepare('SELECT * FROM tools WHERE id = ?').get(id);
  if (!existing) return null;
  const t = normalizeToolInput(data, { isUpdate: true });
  if (!t.name) {
    const err = new Error('工具名稱為必填');
    err.status = 400;
    throw err;
  }
  const ts = nowIso();
  const slug = uniqueSlug(t.slug || existing.slug, id);
  db.prepare(
    `UPDATE tools SET slug = ?, name = ?, tagline = ?, description = ?, category = ?, pricing = ?, platforms = ?,
      url = ?, use_cases = ?, pros = ?, cons = ?, alternatives = ?, difficulty = ?, rating = ?, popularity = ?,
      featured = ?, status = ?, source = ?, updated_at = ? WHERE id = ?`
  ).run(
    slug, t.name, t.tagline, t.description, t.category, t.pricing, JSON.stringify(t.platforms), t.url,
    JSON.stringify(t.useCases), JSON.stringify(t.pros), JSON.stringify(t.cons), JSON.stringify(t.alternatives),
    t.difficulty, t.rating, t.popularity, t.featured, t.status, t.source || existing.source, ts, id
  );
  if (data.tags !== undefined) syncTags(id, t.tagSlugs);
  return getToolById(id);
}

function syncTags(toolId, tagSlugs) {
  db.prepare('DELETE FROM tool_tags WHERE tool_id = ?').run(toolId);
  if (!tagSlugs?.length) return;
  const find = db.prepare('SELECT id FROM tags WHERE slug = ? AND is_active = 1');
  const link = db.prepare('INSERT OR IGNORE INTO tool_tags (tool_id, tag_id) VALUES (?, ?)');
  for (const slug of tagSlugs) {
    const tag = find.get(slug);
    if (tag) link.run(toolId, tag.id);
  }
}

export function deleteTool(id) {
  const info = db.prepare('DELETE FROM tools WHERE id = ?').run(id);
  return info.changes > 0;
}

export function bulkToolAction(ids, action) {
  const list = ids.map(Number).filter(Number.isFinite);
  if (!list.length) return 0;
  const placeholders = list.map(() => '?').join(',');
  const ts = nowIso();
  let sql = '';
  if (action === 'delete') sql = `DELETE FROM tools WHERE id IN (${placeholders})`;
  else if (action === 'publish') sql = `UPDATE tools SET status = 'published', updated_at = '${ts}' WHERE id IN (${placeholders})`;
  else if (action === 'draft') sql = `UPDATE tools SET status = 'draft', updated_at = '${ts}' WHERE id IN (${placeholders})`;
  else if (action === 'feature') sql = `UPDATE tools SET featured = 1, updated_at = '${ts}' WHERE id IN (${placeholders})`;
  else if (action === 'unfeature') sql = `UPDATE tools SET featured = 0, updated_at = '${ts}' WHERE id IN (${placeholders})`;
  else return 0;
  return db.prepare(sql).run(...list).changes;
}

export function listAdminTools({ q = '', status = '', category = '', page = 1, limit = 20, sort = 'updated' } = {}) {
  const where = [];
  const params = [];
  if (q) {
    where.push('(name LIKE ? OR tagline LIKE ? OR category LIKE ? OR slug LIKE ?)');
    const like = `%${q}%`;
    params.push(like, like, like, like);
  }
  if (status) { where.push('status = ?'); params.push(status); }
  if (category) { where.push('category = ?'); params.push(category); }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const order = sort === 'name' ? 'name ASC' : sort === 'rating' ? 'rating DESC' : sort === 'created' ? 'created_at DESC' : 'updated_at DESC';
  const total = db.prepare(`SELECT COUNT(*) AS c FROM tools ${whereSql}`).get(...params).c;
  const pageNum = Math.max(1, Number(page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(limit) || 20));
  const rows = db
    .prepare(`SELECT * FROM tools ${whereSql} ORDER BY ${order} LIMIT ? OFFSET ?`)
    .all(...params, pageSize, (pageNum - 1) * pageSize);
  const map = tagsForTools(rows.map((r) => r.id));
  return {
    items: rows.map((r) => hydrateTool(r, map.get(r.id) || [])),
    total,
    page: pageNum,
    limit: pageSize,
    pages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export function getTagsAdmin() {
  return getAllTags({ activeOnly: false });
}

export function createTag(data) {
  const name = String(data.name || '').trim();
  if (!name) {
    const err = new Error('標籤名稱為必填');
    err.status = 400;
    throw err;
  }
  const slug = slugify(data.slug || data.name) || `tag-${Date.now().toString(36)}`;
  const exists = db.prepare('SELECT id FROM tags WHERE slug = ?').get(slug);
  if (exists) {
    const err = new Error('標籤 slug 已存在');
    err.status = 400;
    throw err;
  }
  const ts = nowIso();
  const max = db.prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM tags').get().m;
  const info = db
    .prepare(
      `INSERT INTO tags (slug, name, description, icon, color, sort_order, is_active, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      slug, name, String(data.description || '').slice(0, 200), String(data.icon || '🏷️').slice(0, 8),
      String(data.color || '#6366f1').slice(0, 20), Number(data.sortOrder) || max + 1,
      data.isActive === false ? 0 : 1, ts, ts
    );
  return db.prepare('SELECT * FROM tags WHERE id = ?').get(Number(info.lastInsertRowid));
}

export function updateTag(id, data) {
  const existing = db.prepare('SELECT * FROM tags WHERE id = ?').get(id);
  if (!existing) return null;
  const name = String(data.name ?? existing.name).trim();
  if (!name) {
    const err = new Error('標籤名稱為必填');
    err.status = 400;
    throw err;
  }
  const slug = slugify(data.slug ?? existing.slug) || existing.slug;
  const clash = db.prepare('SELECT id FROM tags WHERE slug = ? AND id != ?').get(slug, id);
  if (clash) {
    const err = new Error('標籤 slug 已存在');
    err.status = 400;
    throw err;
  }
  db.prepare(
    `UPDATE tags SET slug = ?, name = ?, description = ?, icon = ?, color = ?, sort_order = ?, is_active = ?, updated_at = ?
     WHERE id = ?`
  ).run(
    slug, name, String(data.description ?? existing.description).slice(0, 200),
    String(data.icon ?? existing.icon).slice(0, 8), String(data.color ?? existing.color).slice(0, 20),
    Math.max(1, Number(data.sortOrder ?? existing.sort_order) || 1),
    (data.isActive ?? !!existing.is_active) ? 1 : 0, nowIso(), id
  );
  return db.prepare('SELECT * FROM tags WHERE id = ?').get(id);
}

export function deleteTag(id) {
  return db.prepare('DELETE FROM tags WHERE id = ?').run(id).changes > 0;
}

export function getStats() {
  const total = db.prepare('SELECT COUNT(*) AS c FROM tools').get().c;
  const published = db.prepare("SELECT COUNT(*) AS c FROM tools WHERE status = 'published'").get().c;
  const drafts = total - published;
  const tags = db.prepare('SELECT COUNT(*) AS c FROM tags WHERE is_active = 1').get().c;
  const avgRating = db.prepare('SELECT COALESCE(AVG(rating), 0) AS r FROM tools').get().r;
  const views = db.prepare('SELECT COALESCE(SUM(views), 0) AS v FROM tools').get().v;
  const featured = db.prepare('SELECT COUNT(*) AS c FROM tools WHERE featured = 1').get().c;
  const geminiCount = db.prepare("SELECT COUNT(*) AS c FROM tools WHERE source = 'gemini'").get().c;
  const since = new Date(Date.now() - 7 * 86400000).toISOString();
  const recent7 = db.prepare('SELECT COUNT(*) AS c FROM tools WHERE created_at >= ?').get(since).c;
  const byCategory = db
    .prepare("SELECT category, COUNT(*) AS count FROM tools WHERE status = 'published' GROUP BY category ORDER BY count DESC")
    .all();
  const byPricing = db
    .prepare("SELECT pricing, COUNT(*) AS count FROM tools WHERE status = 'published' GROUP BY pricing ORDER BY count DESC")
    .all();
  const recentTools = db
    .prepare('SELECT * FROM tools ORDER BY created_at DESC LIMIT 6')
    .all();
  const map = tagsForTools(recentTools.map((r) => r.id));
  const topTags = db
    .prepare(
      `SELECT t.id, t.name, t.slug, t.icon, t.color, COUNT(*) AS count
       FROM tags t JOIN tool_tags tt ON tt.tag_id = t.id JOIN tools x ON x.id = tt.tool_id
       WHERE x.status = 'published' GROUP BY t.id ORDER BY count DESC LIMIT 8`
    )
    .all();
  return {
    total, published, drafts, tags, avgRating: Number(avgRating.toFixed(2)), views, featured, geminiCount, recent7,
    categories: CATEGORIES.length,
    byCategory, byPricing, topTags,
    recentTools: recentTools.map((r) => hydrateTool(r, map.get(r.id) || [])),
  };
}

export function getPublicMeta() {
  return {
    siteTitle: getSetting('site_title', '工具座標 ToolAtlas'),
    siteTagline: getSetting('site_tagline', '面向實作的數位工具百科'),
    categories: CATEGORIES,
    pricing: [
      { id: 'free', label: '免費' },
      { id: 'freemium', label: '免費增值' },
      { id: 'paid', label: '付費' },
      { id: 'enterprise', label: '企業方案' },
    ],
    difficulties: [
      { id: 'beginner', label: '入門' },
      { id: 'intermediate', label: '進階' },
      { id: 'advanced', label: '專業' },
    ],
  };
}

/* ---------- 生成任務 ---------- */

export function createJob(job) {
  const ts = nowIso();
  db.prepare(
    `INSERT INTO generation_jobs (id, mode, status, model, requested, total_batches, prompt, options, created_at)
     VALUES (?, ?, 'queued', ?, ?, ?, ?, ?, ?)`
  ).run(job.id, job.mode, job.model, job.requested, job.totalBatches, job.prompt || '', JSON.stringify(job.options || {}), ts);
  return getJob(job.id);
}

export function updateJob(id, fields) {
  const allowed = [
    'status', 'model', 'requested', 'total_batches', 'completed_batches', 'failed_batches',
    'created_count', 'updated_count', 'skipped_count', 'prompt', 'options', 'error', 'started_at', 'finished_at',
  ];
  const sets = [];
  const params = [];
  for (const [k, v] of Object.entries(fields)) {
    if (!allowed.includes(k)) continue;
    sets.push(`${k} = ?`);
    params.push(v);
  }
  if (!sets.length) return;
  db.prepare(`UPDATE generation_jobs SET ${sets.join(', ')} WHERE id = ?`).run(...params, id);
}

export function bumpJob(id, field, amount = 1) {
  db.prepare(`UPDATE generation_jobs SET ${field} = ${field} + ? WHERE id = ?`).run(amount, id);
}

export function addJobLog(jobId, message, level = 'info') {
  db.prepare('INSERT INTO job_logs (job_id, level, message, created_at) VALUES (?, ?, ?, ?)').run(jobId, level, String(message).slice(0, 2000), nowIso());
}

export function getJob(id) {
  const row = db.prepare('SELECT * FROM generation_jobs WHERE id = ?').get(id);
  return row ? mapJob(row) : null;
}

function mapJob(row) {
  return {
    id: row.id, mode: row.mode, status: row.status, model: row.model, requested: row.requested,
    totalBatches: row.total_batches, completedBatches: row.completed_batches, failedBatches: row.failed_batches,
    createdCount: row.created_count, updatedCount: row.updated_count, skippedCount: row.skipped_count,
    prompt: row.prompt, error: row.error, createdAt: row.created_at, startedAt: row.started_at, finishedAt: row.finished_at,
    options: (() => { try { return JSON.parse(row.options || '{}'); } catch { return {}; } })(),
  };
}

export function listJobs(limit = 15) {
  return db.prepare('SELECT * FROM generation_jobs ORDER BY created_at DESC LIMIT ?').all(limit).map(mapJob);
}

export function getJobLogs(jobId, afterId = 0, limit = 300) {
  return db
    .prepare('SELECT * FROM job_logs WHERE job_id = ? AND id > ? ORDER BY id ASC LIMIT ?')
    .all(jobId, Number(afterId) || 0, Math.min(500, Number(limit) || 300))
    .map((r) => ({ id: r.id, level: r.level, message: r.message, createdAt: r.created_at }));
}

/* ---------- 匯入 / 匯出 ---------- */

export function exportAll() {
  return {
    exportedAt: nowIso(),
    version: 1,
    tags: getTagsAdmin(),
    tools: getAllTools({ status: 'all' }),
  };
}

export function importData(data, { mode = 'merge' } = {}) {
  if (!data || typeof data !== 'object') {
    const err = new Error('匯入資料格式錯誤');
    err.status = 400;
    throw err;
  }
  const tags = Array.isArray(data.tags) ? data.tags : [];
  const tools = Array.isArray(data.tools) ? data.tools : [];
  let createdTags = 0;
  let createdTools = 0;
  let updatedTools = 0;

  const tx = () => {
    db.exec('BEGIN');
    try {
      if (mode === 'replace') {
        db.exec('DELETE FROM tool_tags; DELETE FROM tools;');
      }
      for (const tag of tags) {
        const slug = slugify(tag.slug || tag.name);
        if (!slug) continue;
        const exists = db.prepare('SELECT id FROM tags WHERE slug = ?').get(slug);
        if (!exists) {
          createTag({ ...tag, slug });
          createdTags++;
        }
      }
      for (const tool of tools) {
        if (!tool.name) continue;
        const slug = slugify(tool.slug || tool.name);
        const tagSlugs = (tool.tags || []).map((t) => (typeof t === 'string' ? t : t.slug)).filter(Boolean);
        const payload = { ...tool, slug, tags: tagSlugs, source: tool.source || 'import' };
        const existing = slug ? db.prepare('SELECT id FROM tools WHERE slug = ?').get(slug) : null;
        if (existing) {
          updateTool(existing.id, payload);
          updatedTools++;
        } else {
          createTool(payload);
          createdTools++;
        }
      }
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  };
  tx();
  return { createdTags, createdTools, updatedTools };
}
