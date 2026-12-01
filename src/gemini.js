import crypto from 'node:crypto';
import {
  getSetting, getAllTools, getAllTags, createTool, createTag, updateTool, slugify,
  createJob, updateJob, bumpJob, addJobLog, getJob,
} from './db.js';
import { CATEGORIES } from './seed.js';

export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';

export const GEMINI_MODELS = [
  { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen（最高品質，免費額度較少）' },
  { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash（品質優先，尖峰時段可能 503）' },
  { id: 'gemini-3.6-flash', label: 'Gemini 3.6 Flash（穩定 Flash）' },
  { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash Lite（免費額度實用，預設推薦）' },
  { id: 'gemini-3.1-flash-lite', label: 'Gemini 3.1 Flash Lite（最低成本）' },
  { id: 'gemini-3-flash-preview', label: 'Gemini 3 Flash Preview（前一代 Flash）' },
];

export function normalizeGeminiModel(model) {
  return GEMINI_MODELS.some((m) => m.id === model) ? model : DEFAULT_GEMINI_MODEL;
}

export function getGeminiKey() {
  return process.env.GEMINI_API_KEY || getSetting('gemini_api_key', '');
}

export function maskKey(key) {
  if (!key) return '';
  if (key.length <= 10) return '••••••';
  return `${key.slice(0, 4)}••••••${key.slice(-4)}`;
}

export function hasGeminiKey() {
  return Boolean(getGeminiKey());
}

export async function testGeminiKey(model = DEFAULT_GEMINI_MODEL) {
  const key = getGeminiKey();
  if (!key) throw new Error('尚未設定 Gemini API Key');
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}&pageSize=50`, {
    signal: AbortSignal.timeout(15000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error?.message || `驗證失敗（HTTP ${res.status}）`);
  const models = (data.models || [])
    .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'))
    .map((m) => m.name.replace('models/', ''));
  return { ok: true, models, count: models.length, model };
}

const TAG_CATEGORY_FALLBACK = {
  'ai-writing': 'AI 與智慧', 'ai-image': 'AI 與智慧', 'ai-video': 'AI 與智慧', 'ai-code': 'AI 與智慧',
  productivity: '生產力', 'note-taking': '生產力', 'project-management': '生產力',
  design: '設計與創意', 'ui-ux': '設計與創意',
  'no-code': '開發與 IT', developer: '開發與 IT', automation: '自動化',
  'data-analytics': '資料與分析', marketing: '行銷與成長', seo: '行銷與成長', 'social-media': '行銷與成長',
  'video-editing': '影音與音訊', audio: '影音與音訊',
  collaboration: '協作與溝通', 'cloud-storage': '協作與溝通',
  security: '安全與隱私', education: '學習與教育', finance: '商業與財務', 'customer-support': '客戶服務',
};

const RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    tools: {
      type: 'ARRAY',
      description: '工具條目陣列',
      items: {
        type: 'OBJECT',
        properties: {
          name: { type: 'STRING' },
          slug: { type: 'STRING' },
          tagline: { type: 'STRING' },
          description: { type: 'STRING' },
          category: { type: 'STRING' },
          tags: { type: 'ARRAY', items: { type: 'STRING' } },
          pricing: { type: 'STRING' },
          platforms: { type: 'ARRAY', items: { type: 'STRING' } },
          url: { type: 'STRING' },
          use_cases: { type: 'ARRAY', items: { type: 'STRING' } },
          pros: { type: 'ARRAY', items: { type: 'STRING' } },
          cons: { type: 'ARRAY', items: { type: 'STRING' } },
          alternatives: { type: 'ARRAY', items: { type: 'STRING' } },
          difficulty: { type: 'STRING' },
          rating: { type: 'NUMBER' },
          popularity: { type: 'INTEGER' },
        },
        required: ['name', 'slug', 'tagline', 'description', 'category', 'tags', 'pricing', 'platforms', 'url',
          'use_cases', 'pros', 'cons', 'alternatives', 'difficulty', 'rating', 'popularity'],
      },
    },
  },
  required: ['tools'],
};

function buildPrompt({ count, focus, category, tagSlugs, tags, existingNames, difficulty }) {
  const tagList = tags.map((t) => `${t.name}（${t.slug}）：${t.description}`).join('\n');
  const selected = tagSlugs.length
    ? `優先使用這些標籤（仍可搭配其他清單內標籤）：${tagSlugs.map((s) => tags.find((t) => t.slug === s)?.name || s).join('、')}`
    : '';
  return `你是「工具座標 ToolAtlas」的資深數位工具研究員與編輯。請產生 ${count} 個【真實存在、目前可公開使用】的數位工具百科條目。

【嚴格規則】
1. 只能收錄真實產品，不可虛構工具名稱、網址或功能。若不確定某產品是否存在，請改用你確定存在的知名工具。
2. 全部使用繁體中文（台灣用語）撰寫；工具名稱與 slug 保留官方英文名稱。
3. 不要與下列已收錄工具重複：${existingNames.join('、') || '（目前無）'}。
4. category 必須完全等於以下其中一項：${CATEGORIES.filter((c) => c !== '其他').join('、')}。
5. pricing 必須是 free、freemium、paid、enterprise 其中之一。
6. difficulty 必須是 beginner、intermediate、advanced 其中之一。
7. tags 請從標籤清單選 2-4 個，使用標籤名稱（不要自行發明新標籤）。
${selected}
8. slug 使用小寫英文 kebab-case，且不得重複。
9. rating 介於 4.0 到 5.0；popularity 為 40 到 100 的整數。
10. url 必須是官方網站首頁，以 https:// 開頭。
11. 每個條目描述要具體、務實，避免空泛行銷詞。description 約 70-140 字；use_cases、pros、cons、alternatives 各 2-4 項。
12. platforms 使用 Web、Windows、macOS、Linux、iOS、Android、Browser Extension、API、Docker 等常見值。

【主題方向】
${focus || '自由選擇不同類型的高實用性工具，涵蓋不同工作情境。'}
${category ? `偏好的分類：${category}` : ''}
${difficulty && difficulty !== 'auto' ? `偏好的上手難度：${difficulty}` : ''}

【可選標籤清單】
${tagList}

請只輸出符合指定 JSON schema 的內容。`;
}

function normalizeGenerated(raw, tags, options) {
  const name = String(raw?.name || '').trim();
  if (!name) return null;
  const byName = new Map();
  const bySlug = new Map();
  for (const t of tags) {
    byName.set(t.name.toLowerCase().replace(/\s+/g, ''), t);
    bySlug.set(t.slug, t);
  }
  const matched = [];
  for (const rawTag of Array.isArray(raw.tags) ? raw.tags : []) {
    const key = String(rawTag || '').trim().toLowerCase().replace(/\s+/g, '');
    const bySlugKey = String(rawTag || '').trim().toLowerCase();
    const tag = byName.get(key) || bySlug.get(bySlugKey);
    if (tag && !matched.includes(tag.slug)) matched.push(tag.slug);
  }
  for (const slug of options.tagSlugs || []) {
    if (matched.length >= 4) break;
    if (!matched.includes(slug) && bySlug.has(slug)) matched.push(slug);
  }
  if (!matched.length) {
    const tag = tags[0];
    if (tag) matched.push(tag.slug);
  }

  let category = String(raw.category || '').trim();
  if (!CATEGORIES.includes(category) || category === '其他') {
    const direct = CATEGORIES.find((c) => category && (c.includes(category) || category.includes(c)));
    category = direct || TAG_CATEGORY_FALLBACK[matched[0]] || '其他';
  }

  const pricingMap = { '免費': 'free', '免費增值': 'freemium', '付費': 'paid', '企業': 'enterprise', 'enterprise': 'enterprise', 'free': 'free', 'freemium': 'freemium', 'paid': 'paid' };
  const pricing = pricingMap[String(raw.pricing || '').trim().toLowerCase()] || 'freemium';
  const difficultyMap = { '入門': 'beginner', '進階': 'intermediate', '專業': 'advanced', beginner: 'beginner', intermediate: 'intermediate', advanced: 'advanced' };
  const difficulty = difficultyMap[String(raw.difficulty || '').trim().toLowerCase()] || 'beginner';
  const arr = (v, max = 4) => (Array.isArray(v) ? v.map((x) => String(x).trim()).filter(Boolean).slice(0, max) : []);
  const rating = Math.min(5, Math.max(3.5, Number(raw.rating) || 4.5));
  const popularity = Math.min(100, Math.max(40, Math.round(Number(raw.popularity) || 70)));
  const platforms = arr(raw.platforms, 6);
  const url = /^https?:\/\//i.test(String(raw.url || '')) ? String(raw.url).trim() : '';

  return {
    name,
    slug: slugify(raw.slug || name) || slugify(name) || `tool-${Date.now().toString(36)}`,
    tagline: String(raw.tagline || '').trim().slice(0, 140),
    description: String(raw.description || '').trim().slice(0, 2600),
    category,
    tags: matched,
    pricing,
    platforms: platforms.length ? platforms : ['Web'],
    url,
    useCases: arr(raw.use_cases),
    pros: arr(raw.pros),
    cons: arr(raw.cons),
    alternatives: arr(raw.alternatives),
    difficulty,
    rating,
    popularity,
    featured: false,
    status: 'published',
    source: 'gemini',
  };
}

function parseJsonText(text) {
  let t = String(text || '').trim();
  if (t.startsWith('```')) t = t.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
  const start = t.indexOf('{');
  const end = t.lastIndexOf('}');
  if (start >= 0 && end > start) t = t.slice(start, end + 1);
  return JSON.parse(t);
}

async function callGemini({ key, model, prompt, signal }) {
  const body = {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.95,
      topP: 0.95,
      maxOutputTokens: 8192,
      responseMimeType: 'application/json',
      responseSchema: RESPONSE_SCHEMA,
    },
  };
  if (!model.includes('pro') && !model.includes('lite')) body.generationConfig.thinkingConfig = { thinkingBudget: 0 };
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;
  let lastError;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.any([signal, AbortSignal.timeout(180000)]),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const message = data?.error?.message || `HTTP ${res.status}`;
        const retryable = res.status === 429 || res.status >= 500;
        if (retryable && attempt < 2) {
          await sleep(1200 * (attempt + 1));
          continue;
        }
        throw new Error(`Gemini API：${message}`);
      }
      const candidate = data.candidates?.[0];
      if (!candidate) {
        const reason = data.promptFeedback?.blockReason || '沒有回傳內容';
        throw new Error(`Gemini 未生成內容（${reason}）`);
      }
      const text = (candidate.content?.parts || [])
        .filter((p) => !p.thought)
        .map((p) => p.text || '')
        .join('');
      if (!text) throw new Error('Gemini 回傳空白內容');
      const parsed = parseJsonText(text);
      if (!Array.isArray(parsed.tools)) throw new Error('回傳格式缺少 tools 陣列');
      return parsed.tools;
    } catch (err) {
      lastError = err;
      if (signal?.aborted) throw err;
      if (attempt >= 2 || /API key not valid|API_KEY_INVALID|400/i.test(err.message)) break;
      await sleep(1500 * (attempt + 1));
    }
  }
  throw lastError;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const jobs = new Map();

export function cancelJob(id) {
  const state = jobs.get(id);
  if (!state) return false;
  state.cancelled = true;
  try { state.controller.abort(); } catch { /* noop */ }
  updateJob(id, { status: 'cancelled', finished_at: new Date().toISOString() });
  addJobLog(id, '使用者已取消任務', 'warn');
  return true;
}

export function isJobActive(id) {
  const state = jobs.get(id);
  return Boolean(state && !state.cancelled && !state.done);
}

export function startGeneration(options) {
  const key = getGeminiKey();
  if (!key) {
    const err = new Error('尚未設定 Gemini API Key，請先在生成頁面或 .env 設定。');
    err.code = 'NO_KEY';
    throw err;
  }
  const model = normalizeGeminiModel(options.model);
  const mode = options.mode === 'volume' ? 'volume' : 'speed';
  const count = Math.min(100, Math.max(1, Number(options.count) || 12));
  const batchSize = mode === 'speed' ? 2 : 10;
  const totalBatches = Math.ceil(count / batchSize);
  const id = `job_${crypto.randomBytes(6).toString('hex')}`;
  const job = createJob({
    id,
    mode,
    model,
    requested: count,
    totalBatches,
    prompt: String(options.focus || ''),
    options: {
      count, concurrency: Number(options.concurrency) || (mode === 'speed' ? 5 : 2),
      focus: String(options.focus || ''), category: String(options.category || ''),
      tagSlugs: Array.isArray(options.tagSlugs) ? options.tagSlugs : [],
      difficulty: String(options.difficulty || 'auto'), overwrite: Boolean(options.overwrite),
      batchSize,
    },
  });
  const state = { cancelled: false, done: false, controller: new AbortController() };
  jobs.set(id, state);
  addJobLog(id, `任務已建立：${mode === 'speed' ? '高速生成' : '高量生成'} · ${model} · 目標 ${count} 個工具 · ${totalBatches} 個批次`, 'info');
  runJob({ id, key, model, mode, count, batchSize, state, options }).catch((err) => {
    updateJob(id, { status: 'error', error: err.message.slice(0, 500), finished_at: new Date().toISOString() });
    addJobLog(id, `任務失敗：${err.message}`, 'error');
    state.done = true;
    jobs.delete(id);
  });
  return job;
}

async function runJob({ id, key, model, mode, count, batchSize, state, options }) {
  updateJob(id, { status: 'running', started_at: new Date().toISOString() });
  const tags = getAllTags({ activeOnly: true });
  const existing = getAllTools({ status: 'all' });
  const existingNames = existing.map((t) => t.name);
  const nameIndex = new Set(existing.map((t) => t.name.toLowerCase()));
  const slugIndex = new Set(existing.map((t) => t.slug));
  const allowNewTags = getSetting('allow_new_tags', 'false') === 'true';
  const concurrency = Math.max(1, Math.min(mode === 'speed' ? 8 : 4, Number(options.concurrency) || (mode === 'speed' ? 5 : 2)));
  const batches = [];
  for (let i = 0; i < Math.ceil(count / batchSize); i++) {
    batches.push(Math.min(batchSize, count - i * batchSize));
  }
  let cursor = 0;
  const runOne = async () => {
    while (!state.cancelled) {
      const idx = cursor++;
      if (idx >= batches.length) return;
      const size = batches[idx];
      const prompt = buildPrompt({
        count: size,
        focus: options.focus,
        category: options.category,
        tagSlugs: options.tagSlugs || [],
        tags,
        existingNames: existingNames.slice(-100),
        difficulty: options.difficulty,
      });
      try {
        addJobLog(id, `批次 ${idx + 1}/${batches.length} 送出（要求 ${size} 個）`, 'info');
        const rawTools = await callGemini({ key, model, prompt, signal: state.controller.signal });
        if (state.cancelled) return;
        let createdHere = 0;
        for (const raw of rawTools) {
          if (state.cancelled) break;
          const normalized = normalizeGenerated(raw, tags, options);
          if (!normalized) continue;
          const nameKey = normalized.name.toLowerCase();
          const existingTool = existing.find((t) => t.slug === normalized.slug || t.name.toLowerCase() === nameKey);
          if (existingTool) {
            if (options.overwrite) {
              updateTool(existingTool.id, { ...normalized, source: 'gemini' });
              bumpJob(id, 'updated_count');
              addJobLog(id, `↻ 更新「${normalized.name}」`, 'success');
            } else {
              bumpJob(id, 'skipped_count');
              addJobLog(id, `– 略過重複「${normalized.name}」`, 'warn');
            }
            continue;
          }
          if (nameIndex.has(nameKey)) {
            bumpJob(id, 'skipped_count');
            continue;
          }
          // 若模型回傳的標籤不在清單內且允許新增，補建標籤
          if (allowNewTags) {
            for (const rawTag of Array.isArray(raw.tags) ? raw.tags : []) {
              const tname = String(rawTag || '').trim();
              if (!tname) continue;
              if (tags.some((t) => t.name === tname || t.slug === slugify(tname))) continue;
              try {
                const newTag = createTag({ name: tname, slug: slugify(tname), icon: '✨', color: '#6366f1', description: '由 Gemini 自動建立的標籤' });
                tags.push({ ...newTag, slug: newTag.slug, name: newTag.name });
                addJobLog(id, `✚ 新增標籤「${tname}」`, 'info');
              } catch { /* duplicate */ }
            }
          }
          const tool = createTool(normalized);
          existing.push(tool);
          existingNames.push(tool.name);
          nameIndex.add(nameKey);
          slugIndex.add(tool.slug);
          bumpJob(id, 'created_count');
          createdHere++;
          addJobLog(id, `+ 新增「${tool.name}」 ${tool.tags.map((t) => `#${t.name}`).join(' ')}`, 'success');
        }
        if (!state.cancelled) {
          bumpJob(id, 'completed_batches');
          addJobLog(id, `批次 ${idx + 1} 完成，寫入 ${createdHere} 個工具`, 'info');
        }
      } catch (err) {
        if (state.cancelled) return;
        bumpJob(id, 'failed_batches');
        bumpJob(id, 'completed_batches');
        addJobLog(id, `批次 ${idx + 1} 失敗：${err.message}`, 'error');
      }
    }
  };

  await Promise.all(Array.from({ length: Math.min(concurrency, batches.length) }, () => runOne()));
  state.done = true;
  jobs.delete(id);
  const finalJob = getJob(id);
  if (state.cancelled) {
    updateJob(id, { status: 'cancelled', finished_at: new Date().toISOString() });
    addJobLog(id, '任務已取消', 'warn');
    return;
  }
  const allFailed = finalJob && finalJob.failedBatches >= finalJob.totalBatches;
  updateJob(id, {
    status: allFailed ? 'error' : 'done',
    error: allFailed ? '所有批次皆失敗，請檢查 API Key、模型或配額。' : '',
    finished_at: new Date().toISOString(),
  });
  addJobLog(
    id,
    `任務完成：新增 ${finalJob?.createdCount || 0}、更新 ${finalJob?.updatedCount || 0}、略過 ${finalJob?.skippedCount || 0}`,
    allFailed ? 'error' : 'success'
  );
}
