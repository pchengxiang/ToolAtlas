import './src/env.js';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  getAllTools, getAllTags, getTagsAdmin, getToolById, getToolBySlug, getPublicMeta, getStats,
  listAdminTools, createTool, updateTool, deleteTool, bulkToolAction,
  createTag, updateTag, deleteTag, getSettings, setSetting, getSetting,
  createJob, getJob, listJobs, getJobLogs, exportAll, importData,
} from './src/db.js';
import { searchTools } from './src/search.js';
import { verifyPassword, hashPassword, signSession, verifySession, parseCookies, RateLimiter } from './src/auth.js';
import { startGeneration, cancelJob, testGeminiKey, getGeminiKey, maskKey, GEMINI_MODELS, DEFAULT_GEMINI_MODEL, normalizeGeminiModel } from './src/gemini.js';
import { recommendBundle, publicBundlePresets } from './src/bundles.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, 'public');
const PORT = Number(process.env.PORT) || 3000;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

const loginLimiter = new RateLimiter({ windowMs: 10 * 60 * 1000, max: 10 });
const bundleLimiter = new RateLimiter({ windowMs: 60 * 1000, max: 20 });

function securityHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; font-src 'self'; frame-ancestors 'self'"
  );
}

function sendJson(res, status, data, extraHeaders = {}) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(body),
    ...extraHeaders,
  });
  res.end(body);
}

function sendError(res, status, message) {
  sendJson(res, status, { error: message });
}

function readJson(req, limit = 8 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(Object.assign(new Error('請求內容過大'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(Object.assign(new Error('JSON 格式錯誤'), { status: 400 }));
      }
    });
    req.on('error', reject);
  });
}

function isAuthed(req) {
  const cookies = parseCookies(req.headers.cookie || '');
  return verifySession(cookies.ta_session, getSetting('secret'));
}

function clientIp(req) {
  return (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress || 'local';
}

function sessionCookie(token) {
  return `ta_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${12 * 60 * 60}`;
}

function publicToolDetail(tool) {
  if (!tool) return null;
  const all = getAllTools();
  const tagSlugs = new Set(tool.tags.map((t) => t.slug));
  const related = all
    .filter((t) => t.slug !== tool.slug)
    .map((t) => {
      const overlap = t.tags.filter((x) => tagSlugs.has(x.slug)).length;
      return { t, overlap, sameCategory: t.category === tool.category };
    })
    .filter((x) => x.overlap > 0 || x.sameCategory)
    .sort((a, b) => b.overlap - a.overlap || (b.sameCategory - a.sameCategory) || b.t.rating - a.t.rating)
    .slice(0, 4)
    .map((x) => x.t);
  return { tool, related };
}

async function handleApi(req, res, url) {
  const p = url.pathname;
  const method = req.method;
  const q = url.searchParams;

  // ---------- Public ----------
  if (method === 'GET' && p === '/api/health') {
    return sendJson(res, 200, { ok: true, time: new Date().toISOString(), service: 'toolatlas' });
  }

  if (method === 'GET' && p === '/api/meta') {
    const stats = getStats();
    return sendJson(res, 200, {
      ...getPublicMeta(),
      stats: {
        tools: stats.published,
        tags: stats.tags,
        categories: stats.categories,
        featured: stats.featured,
        views: stats.views,
        avgRating: stats.avgRating,
      },
      generatedCount: stats.geminiCount,
    });
  }

  if (method === 'GET' && p === '/api/tags') {
    return sendJson(res, 200, { tags: getAllTags() });
  }

  if (method === 'GET' && p === '/api/bundles/presets') {
    return sendJson(res, 200, { presets: publicBundlePresets() });
  }

  if (method === 'POST' && p === '/api/bundles/recommend') {
    const limit = bundleLimiter.check(clientIp(req));
    if (!limit.ok) {
      return sendJson(res, 429, { error: `請求過於頻繁，請 ${limit.retryAfter} 秒後再試` }, { 'Retry-After': String(limit.retryAfter) });
    }
    const body = await readJson(req, 32 * 1024);
    const goal = String(body.goal || '').replace(/\s+/g, ' ').trim().slice(0, 300);
    if (goal.length < 2) return sendError(res, 400, '請描述你想完成的目標（至少 2 個字）');
    const preset = String(body.preset || '').slice(0, 40);
    try {
      const result = await recommendBundle({ goal, preset, allowGemini: body.useGemini !== false });
      return sendJson(res, 200, result);
    } catch (err) {
      return sendError(res, 500, err.message || '組合包推薦失敗');
    }
  }

  if (method === 'GET' && p === '/api/tools') {
    const tags = [...q.getAll('tag'), ...q.getAll('tags').flatMap((v) => v.split(','))].filter(Boolean);
    const result = searchTools(getAllTools(), {
      q: q.get('q') || '',
      tags,
      pricing: q.get('pricing') || '',
      difficulty: q.get('difficulty') || '',
      category: q.get('category') || '',
      platform: q.get('platform') || '',
      featured: q.get('featured') || '',
      sort: q.get('sort') || '',
      page: q.get('page') || 1,
      limit: q.get('limit') || 12,
    });
    return sendJson(res, 200, result);
  }

  const publicDetail = p.match(/^\/api\/tools\/([^/]+)$/);
  if (method === 'GET' && publicDetail) {
    const slug = decodeURIComponent(publicDetail[1]);
    const tool = getToolBySlug(slug, { incrementViews: true });
    if (!tool || tool.status !== 'published') return sendError(res, 404, '找不到這個工具');
    return sendJson(res, 200, publicToolDetail(tool));
  }

  // ---------- Admin session ----------
  if (method === 'GET' && p === '/api/admin/me') {
    return sendJson(res, 200, { authenticated: isAuthed(req) });
  }

  if (method === 'POST' && p === '/api/admin/login') {
    const limit = loginLimiter.check(clientIp(req));
    if (!limit.ok) {
      return sendJson(res, 429, { error: `嘗試次數過多，請 ${limit.retryAfter} 秒後再試` }, { 'Retry-After': String(limit.retryAfter) });
    }
    const body = await readJson(req, 64 * 1024);
    const stored = getSetting('admin_password_hash');
    if (!verifyPassword(body.password || '', stored)) {
      return sendError(res, 401, '密碼錯誤');
    }
    loginLimiter.reset(clientIp(req));
    const token = signSession(getSetting('secret'));
    res.setHeader('Set-Cookie', sessionCookie(token));
    return sendJson(res, 200, { ok: true });
  }

  if (method === 'POST' && p === '/api/admin/logout') {
    res.setHeader('Set-Cookie', 'ta_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0');
    return sendJson(res, 200, { ok: true });
  }

  if (p.startsWith('/api/admin/') && !isAuthed(req)) {
    return sendError(res, 401, '請先登入後台');
  }

  // ---------- Admin ----------
  if (method === 'GET' && p === '/api/admin/stats') {
    return sendJson(res, 200, getStats());
  }

  if (method === 'GET' && p === '/api/admin/tools') {
    return sendJson(res, 200, listAdminTools({
      q: q.get('q') || '',
      status: q.get('status') || '',
      category: q.get('category') || '',
      page: q.get('page') || 1,
      limit: q.get('limit') || 20,
      sort: q.get('sort') || 'updated',
    }));
  }

  if (method === 'POST' && p === '/api/admin/tools/bulk') {
    const body = await readJson(req);
    const actions = new Set(['publish', 'draft', 'feature', 'unfeature', 'delete']);
    if (!actions.has(body.action)) return sendError(res, 400, '不支援的批次操作');
    const ids = Array.isArray(body.ids) ? body.ids.map(Number).filter(Number.isFinite) : [];
    if (!ids.length) return sendError(res, 400, '請至少選擇一個工具');
    const count = bulkToolAction(ids, body.action);
    return sendJson(res, 200, { ok: true, affected: count });
  }

  if (method === 'POST' && p === '/api/admin/tools') {
    const body = await readJson(req);
    const tool = createTool(body);
    return sendJson(res, 201, { tool });
  }

  const adminTool = p.match(/^\/api\/admin\/tools\/(\d+)$/);
  if (adminTool) {
    const id = Number(adminTool[1]);
    if (method === 'GET') {
      const tool = getToolById(id);
      return tool ? sendJson(res, 200, { tool }) : sendError(res, 404, '找不到工具');
    }
    if (method === 'PUT') {
      const body = await readJson(req);
      const tool = updateTool(id, body);
      return tool ? sendJson(res, 200, { tool }) : sendError(res, 404, '找不到工具');
    }
    if (method === 'DELETE') {
      return deleteTool(id) ? sendJson(res, 200, { ok: true }) : sendError(res, 404, '找不到工具');
    }
  }

  if (method === 'GET' && p === '/api/admin/tags') {
    return sendJson(res, 200, { tags: getTagsAdmin() });
  }

  if (method === 'POST' && p === '/api/admin/tags') {
    const body = await readJson(req);
    const tag = createTag(body);
    return sendJson(res, 201, { tag });
  }

  const adminTag = p.match(/^\/api\/admin\/tags\/(\d+)$/);
  if (adminTag) {
    const id = Number(adminTag[1]);
    if (method === 'PUT') {
      const body = await readJson(req);
      const tag = updateTag(id, body);
      return tag ? sendJson(res, 200, { tag }) : sendError(res, 404, '找不到標籤');
    }
    if (method === 'DELETE') {
      return deleteTag(id) ? sendJson(res, 200, { ok: true }) : sendError(res, 404, '找不到標籤');
    }
  }

  if (method === 'GET' && p === '/api/admin/settings') {
    const settings = getSettings();
    const key = getGeminiKey();
    return sendJson(res, 200, {
      siteTitle: settings.site_title || '',
      siteTagline: settings.site_tagline || '',
      geminiModel: normalizeGeminiModel(settings.gemini_model),
      allowNewTags: settings.allow_new_tags === 'true',
      defaultCount: Number(settings.default_count || 12),
      defaultConcurrency: Number(settings.default_concurrency || 4),
      hasApiKey: Boolean(key),
      maskedApiKey: maskKey(key),
      keySource: process.env.GEMINI_API_KEY ? 'env' : (settings.gemini_api_key ? 'settings' : 'none'),
      isDefaultPassword: verifyPassword('admin1234', settings.admin_password_hash || ''),
      models: GEMINI_MODELS,
    });
  }

  if (method === 'PUT' && p === '/api/admin/settings') {
    const body = await readJson(req);
    if (body.siteTitle !== undefined) setSetting('site_title', String(body.siteTitle).slice(0, 80) || '工具座標 ToolAtlas');
    if (body.siteTagline !== undefined) setSetting('site_tagline', String(body.siteTagline).slice(0, 120));
    if (body.geminiModel !== undefined) {
      if (!GEMINI_MODELS.some((m) => m.id === body.geminiModel)) return sendError(res, 400, '不支援的 Gemini 模型');
      setSetting('gemini_model', body.geminiModel);
    }
    if (body.allowNewTags !== undefined) setSetting('allow_new_tags', body.allowNewTags ? 'true' : 'false');
    if (body.defaultCount !== undefined) setSetting('default_count', String(Math.min(100, Math.max(1, Number(body.defaultCount) || 12))));
    if (body.defaultConcurrency !== undefined) setSetting('default_concurrency', String(Math.min(8, Math.max(1, Number(body.defaultConcurrency) || 4))));
    if (body.clearApiKey) setSetting('gemini_api_key', '');
    else if (typeof body.apiKey === 'string' && body.apiKey.trim()) setSetting('gemini_api_key', body.apiKey.trim());
    if (body.newPassword) {
      const current = getSetting('admin_password_hash');
      if (!verifyPassword(body.currentPassword || '', current)) return sendError(res, 400, '目前密碼不正確');
      if (String(body.newPassword).length < 8) return sendError(res, 400, '新密碼至少需要 8 個字元');
      setSetting('admin_password_hash', hashPassword(body.newPassword));
    }
    const key = getGeminiKey();
    return sendJson(res, 200, {
      ok: true,
      hasApiKey: Boolean(key),
      maskedApiKey: maskKey(key),
      keySource: process.env.GEMINI_API_KEY ? 'env' : (getSetting('gemini_api_key') ? 'settings' : 'none'),
    });
  }

  if (method === 'POST' && p === '/api/admin/gemini/test') {
    const body = await readJson(req, 64 * 1024).catch(() => ({}));
    try {
      const result = await testGeminiKey(body.model ? normalizeGeminiModel(body.model) : normalizeGeminiModel(getSetting('gemini_model', DEFAULT_GEMINI_MODEL)));
      return sendJson(res, 200, result);
    } catch (err) {
      return sendError(res, 400, err.message);
    }
  }

  if (method === 'POST' && p === '/api/admin/generate') {
    const body = await readJson(req);
    const activeTags = new Set(getAllTags().map((t) => t.slug));
    const tagSlugs = (Array.isArray(body.tagSlugs) ? body.tagSlugs : []).filter((s) => activeTags.has(s));
    const model = body.model
      ? String(body.model)
      : normalizeGeminiModel(getSetting('gemini_model', DEFAULT_GEMINI_MODEL));
    if (!GEMINI_MODELS.some((m) => m.id === model)) return sendError(res, 400, '不支援的 Gemini 模型');
    const options = {
      mode: body.mode === 'volume' ? 'volume' : 'speed',
      count: Math.min(100, Math.max(1, Number(body.count) || 12)),
      concurrency: Math.min(8, Math.max(1, Number(body.concurrency) || 4)),
      focus: String(body.focus || '').slice(0, 500),
      category: String(body.category || '').slice(0, 40),
      tagSlugs,
      model,
      difficulty: String(body.difficulty || 'auto'),
      overwrite: Boolean(body.overwrite),
    };
    try {
      const job = startGeneration(options);
      return sendJson(res, 202, { job });
    } catch (err) {
      return sendError(res, err.code === 'NO_KEY' ? 400 : 500, err.message);
    }
  }

  if (method === 'GET' && p === '/api/admin/jobs') {
    return sendJson(res, 200, { jobs: listJobs(Number(q.get('limit')) || 15) });
  }

  const jobDetail = p.match(/^\/api\/admin\/jobs\/([^/]+)$/);
  if (method === 'GET' && jobDetail) {
    const jobId = decodeURIComponent(jobDetail[1]);
    const job = getJob(jobId);
    if (!job) return sendError(res, 404, '找不到任務');
    const logs = getJobLogs(jobId, Number(q.get('after')) || 0);
    return sendJson(res, 200, { job, logs });
  }

  const jobCancel = p.match(/^\/api\/admin\/jobs\/([^/]+)\/cancel$/);
  if (method === 'POST' && jobCancel) {
    const jobId = decodeURIComponent(jobCancel[1]);
    const ok = cancelJob(jobId);
    return ok ? sendJson(res, 200, { ok: true }) : sendError(res, 404, '任務不存在或已結束');
  }

  if (method === 'GET' && p === '/api/admin/export') {
    const data = exportAll();
    const body = JSON.stringify(data, null, 2);
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="toolatlas-export-${new Date().toISOString().slice(0, 10)}.json"`,
      'Content-Length': Buffer.byteLength(body),
      'Cache-Control': 'no-store',
    });
    return res.end(body);
  }

  if (method === 'POST' && p === '/api/admin/import') {
    const body = await readJson(req, 25 * 1024 * 1024);
    const result = importData(body.data, { mode: body.mode === 'replace' ? 'replace' : 'merge' });
    return sendJson(res, 200, { ok: true, ...result });
  }

  return sendError(res, 404, 'API 路徑不存在');
}

function serveStatic(req, res, url) {
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    return sendError(res, 400, '無效的路徑');
  }
  let rel = pathname;
  if (rel === '/' || rel === '') rel = '/index.html';
  else if (rel === '/admin' || rel === '/admin/') rel = '/admin.html';
  else if (rel.startsWith('/tool/')) rel = '/index.html';

  const full = path.resolve(PUBLIC_DIR, `.${rel}`);
  if (!full.startsWith(PUBLIC_DIR + path.sep) && full !== PUBLIC_DIR) {
    return sendError(res, 403, '禁止存取');
  }
  let stat;
  try {
    stat = fs.statSync(full);
    if (stat.isDirectory()) {
      rel = `${rel.replace(/\/$/, '')}/index.html`;
      return serveStatic(req, res, new URL(rel, 'http://localhost'));
    }
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end('<meta charset="utf-8"><body style="font-family:sans-serif;padding:48px;background:#111;color:#eee"><h1>404</h1><p>找不到這個頁面。</p><a href="/" style="color:#d8ff4f">回到首頁</a></body>');
  }
  const ext = path.extname(full).toLowerCase();
  const noCache = ext === '.html' || ext === '.js' || ext === '.css';
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Content-Length': stat.size,
    'Cache-Control': noCache ? 'no-cache' : 'public, max-age=3600',
  });
  if (req.method === 'HEAD') return res.end();
  fs.createReadStream(full).pipe(res);
}

const server = http.createServer(async (req, res) => {
  securityHeaders(res);
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  try {
    if (url.pathname.startsWith('/api/')) {
      if (!['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD'].includes(req.method)) {
        return sendError(res, 405, '不支援的請求方法');
      }
      await handleApi(req, res, url);
      return;
    }
    serveStatic(req, res, url);
  } catch (err) {
    const status = err.status || (err.code === 'ERR_SQLITE_ERROR' ? 400 : 500);
    if (status >= 500) console.error('[server]', err);
    if (!res.headersSent) sendError(res, status, err.message || '伺服器錯誤');
    else res.end();
  }
});

server.listen(PORT, () => {
  console.log(`\n  工具座標 ToolAtlas 已啟動`);
  console.log(`  ➜ 前台：http://localhost:${PORT}`);
  console.log(`  ➜ 後台：http://localhost:${PORT}/admin  (預設密碼：${process.env.ADMIN_PASSWORD || 'admin1234'})`);
  console.log(`  ➜ Gemini：${getGeminiKey() ? '已設定 API Key' : '尚未設定 API Key（可於後台設定）'}\n`);
});
