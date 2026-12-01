const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

const CATEGORY_GRADIENT = {
  'AI 與智慧': ['#6d4aff', '#e84dbd'],
  '生產力': ['#f59e0b', '#ef4444'],
  '設計與創意': ['#f43f5e', '#a855f7'],
  '開發與 IT': ['#0ea5e9', '#4f46e5'],
  '行銷與成長': ['#ef4444', '#f97316'],
  '影音與音訊': ['#8b5cf6', '#06b6d4'],
  '協作與溝通': ['#10b981', '#0ea5e9'],
  '資料與分析': ['#6366f1', '#22c55e'],
  '自動化': ['#f59e0b', '#8b5cf6'],
  '安全與隱私': ['#475569', '#0f766e'],
  '學習與教育': ['#fbbf24', '#16a34a'],
  '商業與財務': ['#16a34a', '#0ea5e9'],
  '客戶服務': ['#fb7185', '#8b5cf6'],
  '其他': ['#64748b', '#334155'],
};

const PLATFORM_LABELS = { free: '免費', freemium: '免費增值', paid: '付費', enterprise: '企業方案' };
const DIFFICULTY_LABELS = { beginner: '入門', intermediate: '進階', advanced: '專業' };

const state = {
  meta: null,
  tags: [],
  allTags: [],
  taxonomies: {},
  q: '',
  tags: [],
  pricing: [],
  difficulty: [],
  platform: '',
  featured: false,
  sort: 'popular',
  page: 1,
  limit: 12,
  total: 0,
  pages: 1,
  items: [],
  loading: false,
  bookmarks: new Set((() => { const v = safeParse(localStorage.getItem('ta_bookmarks'), []); return Array.isArray(v) ? v : []; })()),
  currentTool: null,
  currentRelated: [],
  searchToken: 0,
  palette: { open: false, items: [], selected: 0, timer: null },
  bundle: { presets: [], activePreset: '', running: false, result: null },
};

document.addEventListener('DOMContentLoaded', init);

async function init() {
  initTheme();
  bindGlobalEvents();
  const params = new URLSearchParams(location.search);
  hydrateStateFromUrl(params);
  try {
    const [meta, tagData, bundleData] = await Promise.all([
      fetchJson('/api/meta'),
      fetchJson('/api/tags'),
      fetchJson('/api/bundles/presets').catch(() => ({ presets: [] })),
    ]);
    state.meta = meta;
    state.allTags = tagData.tags;
    state.taxonomies = Object.fromEntries(tagData.tags.map((t) => [t.slug, t]));
    state.bundle.presets = bundleData.presets || [];
    renderMeta(meta);
    renderTags();
    renderMarquee();
    renderBundlePresets();
    if (state.q) $('#heroQuery').value = state.q;
    if (state.sort) $('#sortSelect').value = state.sort;
    syncFilterInputs();
    await loadTools({ reset: true, scroll: false });
    if (params.get('tool')) openTool(params.get('tool'), { push: false });
  } catch (err) {
    toast('載入百科資料失敗，請重新整理頁面', 'error');
    console.error(err);
  }
}

async function fetchJson(url, options = {}) {
  const res = await fetch(url, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `請求失敗（${res.status}）`);
  return data;
}

/* ---------------- theme ---------------- */
function initTheme() {
  const urlTheme = new URLSearchParams(location.search).get('theme');
  const stored = urlTheme === 'light' || urlTheme === 'dark' ? urlTheme : localStorage.getItem('ta_theme');
  const theme = stored || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  document.documentElement.dataset.theme = theme;
  if (urlTheme === 'light' || urlTheme === 'dark') localStorage.setItem('ta_theme', urlTheme);
  updateThemeMeta(theme);
}
function toggleTheme() {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  localStorage.setItem('ta_theme', next);
  updateThemeMeta(next);
}
function updateThemeMeta(theme) {
  let meta = $('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.name = 'theme-color';
    document.head.appendChild(meta);
  }
  meta.content = theme === 'dark' ? '#0b0d10' : '#f3f1ea';
}

/* ---------------- events ---------------- */
function bindGlobalEvents() {
  $('#themeToggle').addEventListener('click', toggleTheme);
  $('#searchTrigger').addEventListener('click', openPalette);
  $('#heroSearch').addEventListener('submit', (e) => {
    e.preventDefault();
    const value = $('#heroQuery').value.trim();
    state.q = value;
    state.page = 1;
    if (value && state.sort === 'popular') state.sort = 'relevance';
    $('#sortSelect').value = state.sort;
    syncUrl();
    loadTools({ reset: true, scroll: true });
  });
  $$('#quickTags [data-quick]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.q = btn.dataset.quick;
      state.page = 1;
      $('#heroQuery').value = state.q;
      if (state.sort === 'popular') state.sort = 'relevance';
      $('#sortSelect').value = state.sort;
      syncUrl();
      loadTools({ reset: true, scroll: true });
    });
  });
  $('#bundleForm').addEventListener('submit', (e) => {
    e.preventDefault();
    runBundleRecommendation({ preset: state.bundle.activePreset });
  });
  $('#bundleGoal').addEventListener('input', () => {
    state.bundle.activePreset = '';
    $$('.bundle-preset').forEach((el) => el.classList.remove('active'));
  });
  $('#bundlePresets').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-preset]');
    if (!btn) return;
    const preset = state.bundle.presets.find((p) => p.slug === btn.dataset.preset);
    if (!preset) return;
    state.bundle.activePreset = preset.slug;
    $('#bundleGoal').value = preset.goal;
    $$('.bundle-preset').forEach((el) => el.classList.toggle('active', el === btn));
    runBundleRecommendation({ preset: preset.slug });
  });
  $('#bundleResult').addEventListener('click', onBundleResultClick);
  $('#tagFilter').addEventListener('input', (e) => filterTagCards(e.target.value));
  $('#tagGrid').addEventListener('click', (e) => {
    const card = e.target.closest('[data-tag]');
    if (!card) return;
    toggleTag(card.dataset.tag, true);
  });
  $('#toolGrid').addEventListener('click', (e) => {
    const bookmark = e.target.closest('[data-bookmark]');
    if (bookmark) {
      e.stopPropagation();
      toggleBookmark(bookmark.dataset.bookmark);
      return;
    }
    const card = e.target.closest('[data-tool]');
    if (card) openTool(card.dataset.tool);
  });
  $('#loadMore').addEventListener('click', () => {
    state.page += 1;
    loadTools({ append: true });
  });
  $('#sortSelect').addEventListener('change', (e) => {
    state.sort = e.target.value;
    state.page = 1;
    syncUrl();
    loadTools({ reset: true });
  });
  $$('input[name="pricing"]').forEach((el) => el.addEventListener('change', () => {
    state.pricing = $$('input[name="pricing"]:checked').map((x) => x.value);
    state.page = 1;
    syncUrl();
    loadTools({ reset: true, scroll: true });
  }));
  $$('input[name="difficulty"]').forEach((el) => el.addEventListener('change', () => {
    state.difficulty = $$('input[name="difficulty"]:checked').map((x) => x.value);
    state.page = 1;
    syncUrl();
    loadTools({ reset: true, scroll: true });
  }));
  $$('input[name="platform"]').forEach((el) => el.addEventListener('change', () => {
    const checked = $$('input[name="platform"]:checked').map((x) => x.value);
    state.platform = checked[0] || '';
    syncUrl();
    state.page = 1;
    loadTools({ reset: true, scroll: true });
  }));
  $('#featuredOnly').addEventListener('change', (e) => {
    state.featured = e.target.checked;
    state.page = 1;
    syncUrl();
    loadTools({ reset: true, scroll: true });
  });
  $('#clearFilters').addEventListener('click', clearAllFilters);
  $('#emptyReset').addEventListener('click', clearAllFilters);
  $('#activeFilters').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-remove]');
    if (!btn) return;
    removeFilter(btn.dataset.remove, btn.dataset.value || '');
  });
  $('#mobileFilterBtn').addEventListener('click', () => {
    $('#filterPanel').classList.add('open');
    document.body.classList.add('filter-open');
  });
  $('#filterPanel').addEventListener('click', (e) => {
    if (e.target === $('#filterPanel')) return;
  });
  document.addEventListener('click', (e) => {
    if (!document.body.classList.contains('filter-open')) return;
    const panel = $('#filterPanel');
    if (panel.contains(e.target) || e.target.closest('#mobileFilterBtn')) return;
    panel.classList.remove('open');
    document.body.classList.remove('filter-open');
  });
  window.addEventListener('scroll', () => {
    $('#siteHeader').classList.toggle('scrolled', scrollY > 8);
  }, { passive: true });
  window.addEventListener('popstate', onPopState);

  // modal
  $$('[data-close-modal]').forEach((el) => el.addEventListener('click', () => closeModal()));
  $('#modalContent').addEventListener('click', onModalClick);

  // palette
  $('#paletteInput').addEventListener('input', onPaletteInput);
  $('#paletteResults').addEventListener('click', onPaletteClick);
  $$('[data-close-palette]').forEach((el) => el.addEventListener('click', closePalette));
  document.addEventListener('keydown', onKeydown);
}

async function loadTools({ reset = false, append = false, scroll = false } = {}) {
  const token = ++state.searchToken;
  state.loading = true;
  updateResultSummary();
  if (reset) state.page = 1;
  const params = new URLSearchParams();
  if (state.q) params.set('q', state.q);
  state.tags.forEach((tag) => params.append('tag', tag));
  if (state.pricing.length) params.set('pricing', state.pricing.join(','));
  if (state.difficulty.length) params.set('difficulty', state.difficulty.join(','));
  if (state.platform) params.set('platform', state.platform);
  if (state.featured) params.set('featured', '1');
  if (state.sort) params.set('sort', state.sort);
  params.set('page', state.page);
  params.set('limit', state.limit);

  try {
    const data = await fetchJson(`/api/tools?${params}`);
    if (token !== state.searchToken) return;
    state.total = data.total;
    state.pages = data.pages;
    state.items = append ? [...state.items, ...data.items] : data.items;
    renderToolGrid();
    renderActiveFilters();
    updateResultSummary();
    renderTagActiveState();
    if (scroll) {
      $('#explore').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  } catch (err) {
    if (token === state.searchToken) toast(err.message || '搜尋失敗', 'error');
  } finally {
    if (token === state.searchToken) {
      state.loading = false;
      updateResultSummary();
    }
  }
}

function updateResultSummary() {
  const count = $('#resultCount');
  if (state.loading && !state.items.length) {
    count.textContent = '搜尋中…';
  } else if (state.total === 0) {
    count.textContent = '沒有符合的工具';
  } else {
    count.textContent = `共 ${state.total} 個工具`;
  }
  const labels = { popular: '依熱門度排序', relevance: '依相關度排序', rating: '依評分排序', newest: '依收錄時間排序', name: '依名稱排序' };
  $('#resultSortLabel').textContent = labels[state.sort] || '';
  $('#viewCount').textContent = state.total ? `PAGE ${state.page} / ${state.pages}` : '';
  $('#loadMoreWrap').hidden = state.items.length >= state.total;
}

function renderToolGrid() {
  const grid = $('#toolGrid');
  const empty = $('#emptyState');
  if (!state.items.length) {
    grid.innerHTML = '';
    empty.hidden = false;
    return;
  }
  empty.hidden = true;
  const query = state.q.toLowerCase();
  grid.innerHTML = state.items.map((tool, i) => {
    const cat = tool.category || '其他';
    const [a, b] = CATEGORY_GRADIENT[cat] || CATEGORY_GRADIENT['其他'];
    const saved = state.bookmarks.has(tool.slug);
    const tags = tool.tags.slice(0, 3).map((t) => `<span class="tag-chip" style="border-color:${safeColor(t.color)}44"><b>${esc(t.name)}</b></span>`).join('');
    return `
      <article class="tool-card" data-tool="${esc(tool.slug)}" tabindex="0" role="button" aria-label="查看 ${esc(tool.name)} 詳情" style="animation-delay:${Math.min(i, 8) * 32}ms">
        <div class="tool-card-top">
          <div class="tool-avatar" style="--a:${a};--b:${b}">${esc(avatarLetter(tool.name))}</div>
          <div class="tool-card-actions">
            ${tool.featured ? '<span class="featured-badge">★ 精選</span>' : ''}
            <button class="bookmark-btn ${saved ? 'saved' : ''}" type="button" data-bookmark="${esc(tool.slug)}" aria-label="${saved ? '移除收藏' : '加入收藏'}" title="${saved ? '移除收藏' : '加入收藏'}">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h12v17l-6-4-6 4V4Z"></path></svg>
            </button>
          </div>
        </div>
        <div class="tool-card-title">
          <h3>${highlight(tool.name, query)}</h3>
          <span class="rating"><b>★ ${tool.rating.toFixed(1)}</b></span>
        </div>
        <p class="tagline">${highlight(tool.tagline, query)}</p>
        <div class="tool-tags">${tags}${tool.tags.length > 3 ? `<span class="tag-chip">+${tool.tags.length - 3}</span>` : ''}</div>
        <div class="tool-card-foot">
          <span class="pricing-pill ${esc(tool.pricing)}">${PLATFORM_LABELS[tool.pricing] || tool.pricing}</span>
          <span class="tool-cat">${esc(cat)}</span>
          <span class="card-arrow">↗</span>
        </div>
      </article>`;
  }).join('');
  // keyboard activation
  $$('.tool-card', grid).forEach((card) => {
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openTool(card.dataset.tool);
      }
    });
  });
}

function renderActiveFilters() {
  const chips = [];
  if (state.q) chips.push({ remove: 'q', label: `搜尋：${state.q}` });
  state.tags.forEach((slug) => {
    const tag = state.taxonomies[slug];
    if (tag) chips.push({ remove: 'tag', value: slug, label: `${tag.icon} ${tag.name}` });
  });
  state.pricing.forEach((p) => chips.push({ remove: 'pricing', value: p, label: PLATFORM_LABELS[p] || p }));
  state.difficulty.forEach((d) => chips.push({ remove: 'difficulty', value: d, label: DIFFICULTY_LABELS[d] || d }));
  if (state.platform) chips.push({ remove: 'platform', label: state.platform });
  if (state.featured) chips.push({ remove: 'featured', label: '只看精選' });
  const wrap = $('#activeFilters');
  if (!chips.length) { wrap.innerHTML = ''; return; }
  wrap.innerHTML = chips.map((c) => `
    <button class="active-filter" type="button" data-remove="${c.remove}" ${c.value ? `data-value="${esc(c.value)}"` : ''}>
      ${esc(c.label)} <span>×</span>
    </button>`).join('') + `<button class="active-filter clear" type="button" data-remove="all">清除全部</button>`;
}

function removeFilter(type, value) {
  if (type === 'all') return clearAllFilters();
  if (type === 'q') { state.q = ''; $('#heroQuery').value = ''; }
  if (type === 'tag') state.tags = state.tags.filter((t) => t !== value);
  if (type === 'pricing') state.pricing = state.pricing.filter((t) => t !== value);
  if (type === 'difficulty') state.difficulty = state.difficulty.filter((t) => t !== value);
  if (type === 'platform') state.platform = '';
  if (type === 'featured') state.featured = false;
  state.page = 1;
  syncFilterInputs();
  syncUrl();
  loadTools({ reset: true });
}

function clearAllFilters() {
  state.q = '';
  state.tags = [];
  state.pricing = [];
  state.difficulty = [];
  state.platform = '';
  state.featured = false;
  state.page = 1;
  state.sort = 'popular';
  $('#heroQuery').value = '';
  $('#sortSelect').value = 'popular';
  syncFilterInputs();
  syncUrl();
  loadTools({ reset: true });
  closeMobileFilters();
}

function syncFilterInputs() {
  $$('input[name="pricing"]').forEach((el) => { el.checked = state.pricing.includes(el.value); });
  $$('input[name="difficulty"]').forEach((el) => { el.checked = state.difficulty.includes(el.value); });
  $$('input[name="platform"]').forEach((el) => { el.checked = el.value === state.platform; });
  $('#featuredOnly').checked = state.featured;
  $('#sortSelect').value = state.sort;
}

function closeMobileFilters() {
  $('#filterPanel').classList.remove('open');
  document.body.classList.remove('filter-open');
}

function toggleTag(slug, scroll = false) {
  if (state.tags.includes(slug)) state.tags = state.tags.filter((t) => t !== slug);
  else state.tags = [...state.tags, slug];
  state.page = 1;
  syncUrl();
  loadTools({ reset: true, scroll });
}

function renderTagActiveState() {
  $$('.tag-card').forEach((card) => card.classList.toggle('active', state.tags.includes(card.dataset.tag)));
}

/* ---------------- meta / tags ---------------- */
function renderMeta(meta) {
  $('#heroToolCount').textContent = meta.stats.tools;
  $('#heroTagCount').textContent = meta.stats.tags;
  $('#heroCatCount').textContent = meta.categories.filter((c) => c !== '其他').length;
  $('#exploreSub').textContent = `收錄 ${meta.stats.tools} 個工具、${meta.stats.tags} 個實戰標籤。依價格、難度與平台交叉篩選，找到最貼近你工作流的工具。`;
  $('#footerUpdated').textContent = `最後更新 ${new Date().toLocaleDateString('zh-TW', { year: 'numeric', month: '2-digit', day: '2-digit' })}`;
  document.title = `${meta.siteTitle} — ${meta.siteTagline}`;
}

function renderTags() {
  const grid = $('#tagGrid');
  grid.innerHTML = state.allTags.map((tag) => `
    <button class="tag-card" type="button" data-tag="${esc(tag.slug)}" style="--tag-color:${safeColor(tag.color)}">
      <div class="tag-card-top">
        <span class="tag-icon">${esc(tag.icon || '🏷️')}</span>
        <span class="tag-count">${tag.toolCount} 個工具</span>
      </div>
      <h3>${esc(tag.name)}</h3>
      <p>${esc(tag.description || '')}</p>
      <span class="tag-arrow">探索此標籤 <span>→</span></span>
    </button>`).join('');
  renderTagActiveState();
}

function filterTagCards(query) {
  const q = query.trim().toLowerCase();
  $$('.tag-card').forEach((card) => {
    const text = card.textContent.toLowerCase();
    card.classList.toggle('hidden', Boolean(q) && !text.includes(q));
  });
}

function renderMarquee() {
  const items = [...state.allTags, ...state.allTags].map((tag) => `
    <span class="marquee-item">${esc(tag.icon || '•')} <b>${esc(tag.name)}</b> <i>${tag.toolCount}</i></span>`).join('');
  $('#marqueeTrack').innerHTML = items;
}

/* ---------------- bundle recommender ---------------- */
function renderBundlePresets() {
  const wrap = $('#bundlePresets');
  if (!state.bundle.presets.length) {
    wrap.hidden = true;
    return;
  }
  wrap.hidden = false;
  wrap.innerHTML = state.bundle.presets.map((preset) => `
    <button class="bundle-preset" type="button" data-preset="${esc(preset.slug)}">
      <span class="bundle-preset-icon" aria-hidden="true">${esc(preset.icon)}</span>
      <span class="bundle-preset-copy"><strong>${esc(preset.title)}</strong><small>${preset.roleCount} 個角色</small></span>
    </button>`).join('');
}

async function runBundleRecommendation({ preset = '' } = {}) {
  if (state.bundle.running) return;
  const goal = $('#bundleGoal').value.trim();
  if (goal.length < 2) {
    toast('請先描述你想完成的目標', 'error');
    $('#bundleGoal').focus();
    return;
  }
  state.bundle.running = true;
  const button = $('#bundleSubmit');
  button.disabled = true;
  button.textContent = '規劃中…';
  renderBundleLoading(goal);
  try {
    const data = await fetchJson('/api/bundles/recommend', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ goal, preset }),
    });
    state.bundle.result = data;
    renderBundleResult(data);
    $('#bundles').scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (err) {
    $('#bundleResult').innerHTML = `
      <div class="empty-state bundle-error">
        <div class="empty-mark">!</div>
        <h3>組合包暫時無法產生</h3>
        <p>${esc(err.message || '請稍後再試')}</p>
        <button class="btn-ghost" type="button" data-bundle-focus>修改目標再試一次</button>
      </div>`;
    toast(err.message || '組合包推薦失敗', 'error');
  } finally {
    state.bundle.running = false;
    button.disabled = false;
    button.innerHTML = '產生組合包 <span>→</span>';
  }
}

function renderBundleLoading(goal) {
  const box = $('#bundleResult');
  box.hidden = false;
  box.innerHTML = `
    <div class="bundle-result-head">
      <div><div class="bundle-result-kicker"><span>⌖ 正在規劃</span></div>
      <h3>${esc(goal)}</h3><p>正在比對工具庫並為每個角色排序候選…</p></div>
    </div>
    <div class="bundle-flow">
      ${Array.from({ length: 6 }).map(() => '<div class="skeleton bundle-role-skeleton"></div>').join('')}
    </div>`;
}

function renderBundleResult(data) {
  const box = $('#bundleResult');
  box.hidden = false;
  const items = data.items || [];
  const gaps = data.gaps || [];
  const engineClass = data.engine === 'gemini-decision-1' ? 'decision' : 'local';
  $('#bundleEngineTitle').textContent = data.engineLabel || '本地規則排序';
  $('#bundleEngineSub').textContent = data.engine === 'gemini-decision-1'
    ? `已用 ${data.model || 'Gemini Decision 1'} 為 ${items.length} 個角色排序`
    : '設定 Gemini API Key 後可改用 Decision 1 排序';
  $('#bundleEngine').classList.toggle('live', data.engine === 'gemini-decision-1');
  if (data.catalogSize) $('#bundleCatalog').textContent = `候選池 ${data.catalogSize} 筆工具`;

  const cards = items.map((item, i) => {
    const cat = item.tool.category || '其他';
    const [a, b] = CATEGORY_GRADIENT[cat] || CATEGORY_GRADIENT['其他'];
    const alts = (item.alternatives || []).map((alt) => `
      <button type="button" class="bundle-alt-chip" data-bundle-alt="${esc(alt.slug)}">${esc(alt.name)}</button>`).join('');
    return `
      <article class="bundle-role-card" style="--role-a:${a};--role-b:${b}">
        <div class="bundle-role-top">
          <span class="bundle-role-step">${String(i + 1).padStart(2, '0')}</span>
          <span class="bundle-role-label">${esc(item.icon)} ${esc(item.role)}</span>
          <span class="bundle-role-score ${item.source === 'decision' ? 'decision' : ''}">${item.source === 'decision' ? `信心 ${item.confidence}%` : `契合 ${item.confidence}%`}</span>
        </div>
        <button class="bundle-tool-card" type="button" data-bundle-tool="${esc(item.tool.slug)}">
          <span class="tool-avatar" style="--a:${a};--b:${b}">${esc(avatarLetter(item.tool.name))}</span>
          <span class="bundle-tool-main">
            <strong>${esc(item.tool.name)}</strong>
            <small>${esc(item.tool.tagline)}</small>
          </span>
          <span class="bundle-tool-arrow" aria-hidden="true">↗</span>
        </button>
        <p class="bundle-role-reason">${esc(item.reason)}</p>
        <div class="bundle-role-meta">
          <span>${esc(PLATFORM_LABELS[item.tool.pricing] || item.tool.pricing)}</span>
          <span>${esc(cat)}</span>
        </div>
        ${alts ? `<div class="bundle-alts"><span>替代</span>${alts}</div>` : ''}
      </article>`;
  }).join('');

  const gapCards = gaps.map((gap) => `
    <article class="bundle-role-card bundle-gap-card">
      <div class="bundle-role-top">
        <span class="bundle-role-step">＋</span>
        <span class="bundle-role-label">${esc(gap.icon)} ${esc(gap.label)}</span>
        <span class="bundle-gap-badge">資料缺口</span>
      </div>
      <p class="bundle-role-reason">${esc(gap.reason)}</p>
      <a class="bundle-gap-link" href="/admin">到後台補充這個角色 <span>→</span></a>
    </article>`).join('');

  const fallback = data.fallbackReason
    ? `<div class="bundle-fallback"><span>LOCAL FALLBACK</span><p>${esc(data.fallbackReason)}</p></div>`
    : '';

  box.innerHTML = `
    <div class="bundle-result-head">
      <div>
        <div class="bundle-result-kicker">
          <span>${esc(data.scenario?.icon || '⌖')} ${esc(data.scenario?.title || '自訂目標')}</span>
          <span class="bundle-source ${engineClass}">${esc(data.engineLabel || '本地規則排序')}</span>
        </div>
        <h3>${esc(data.goal)}</h3>
        <p>已補齊 ${items.length} / ${data.totalRoles || items.length} 個角色${gaps.length ? `，另有 ${gaps.length} 個資料缺口` : ''}。點擊工具可查看完整條目。</p>
      </div>
      <div class="bundle-result-actions">
        <button type="button" class="btn-outline" data-bundle-copy>複製清單</button>
        <button type="button" class="btn-outline" data-bundle-focus>修改目標</button>
      </div>
    </div>
    ${fallback}
    <div class="bundle-flow">${cards}${gapCards}</div>
    <div class="bundle-result-foot">
      <span>排序來源：${esc(data.engineLabel || '本地規則')}</span>
      <span>${data.catalogSize || 0} 筆候選 · ${new Date(data.generatedAt || Date.now()).toLocaleString('zh-TW', { hour12: false })}</span>
    </div>`;
}

function onBundleResultClick(e) {
  const copy = e.target.closest('[data-bundle-copy]');
  if (copy) {
    const result = state.bundle.result;
    if (!result) return;
    const lines = [`${result.scenario?.icon || '⌖'} ${result.scenario?.title || '組合包'}｜${result.goal}`, ''];
    (result.items || []).forEach((item, i) => {
      lines.push(`${i + 1}. ${item.role}：${item.tool.name}${item.tool.url ? ` — ${item.tool.url}` : ''}`);
    });
    if (result.gaps?.length) {
      lines.push('', `資料缺口：${result.gaps.map((g) => g.label).join('、')}`);
    }
    navigator.clipboard.writeText(lines.join('\n'))
      .then(() => toast('已複製組合包清單', 'success'))
      .catch(() => toast('複製失敗', 'error'));
    return;
  }
  const focus = e.target.closest('[data-bundle-focus]');
  if (focus) {
    $('#bundleGoal').focus();
    $('#bundleGoal').select();
    return;
  }
  const tool = e.target.closest('[data-bundle-tool]');
  if (tool) { openTool(tool.dataset.bundleTool); return; }
  const alt = e.target.closest('[data-bundle-alt]');
  if (alt) openTool(alt.dataset.bundleAlt);
}

/* ---------------- detail ---------------- */
async function openTool(slug, { push = true } = {}) {
  if (!slug) return;
  const modal = $('#toolModal');
  modal.hidden = false;
  document.body.classList.add('no-scroll');
  $('#modalContent').innerHTML = '<div style="padding:60px;display:grid;place-items:center"><div class="skeleton" style="width:100%;height:320px"></div></div>';
  try {
    const data = await fetchJson(`/api/tools/${encodeURIComponent(slug)}`);
    state.currentTool = data.tool;
    state.currentRelated = data.related;
    renderToolDetail(data.tool, data.related);
    if (push) syncUrl({ tool: slug, push: true });
  } catch (err) {
    $('#modalContent').innerHTML = `<div class="empty-state" style="border:0"><div class="empty-mark">404</div><h3>找不到這個工具</h3><p>${esc(err.message)}</p></div>`;
  }
}

function closeModal({ push = true } = {}) {
  $('#toolModal').hidden = true;
  document.body.classList.remove('no-scroll');
  state.currentTool = null;
  state.currentRelated = [];
  if (push) syncUrl({ tool: null, push: false });
}

function renderToolDetail(tool, related) {
  const cat = tool.category || '其他';
  const [a, b] = CATEGORY_GRADIENT[cat] || CATEGORY_GRADIENT['其他'];
  const saved = state.bookmarks.has(tool.slug);
  const tags = tool.tags.map((t) => `<button class="tag-chip" type="button" data-detail-tag="${esc(t.slug)}" style="border-color:${safeColor(t.color)}55">${esc(t.icon)} ${esc(t.name)}</button>`).join('');
  const useCases = tool.useCases.map((u) => `<li>${esc(u)}</li>`).join('') || '<li>尚無使用情境資料</li>';
  const pros = tool.pros.map((p) => `<li>${esc(p)}</li>`).join('') || '<li>尚無資料</li>';
  const cons = tool.cons.map((c) => `<li>${esc(c)}</li>`).join('') || '<li>尚無資料</li>';
  const alts = tool.alternatives.map((alt) => `<button class="alt-chip" type="button" data-alt="${esc(alt)}">${esc(alt)}</button>`).join('') || '<span class="alt-chip">尚無資料</span>';
  const relatedHtml = related.length
    ? related.map((r) => {
      const [ra, rb] = CATEGORY_GRADIENT[r.category] || CATEGORY_GRADIENT['其他'];
      return `<button class="related-card" type="button" data-related="${esc(r.slug)}">
        <span class="tool-avatar sm" style="--a:${ra};--b:${rb}">${esc(avatarLetter(r.name))}</span>
        <span class="info"><strong>${esc(r.name)}</strong><span>${esc(r.tagline)}</span></span>
      </button>`;
    }).join('')
    : '<p class="muted" style="font-size:12px">尚無關聯工具</p>';

  $('#modalContent').innerHTML = `
    <div class="detail-hero" style="--a:${a};--b:${b}">
      <div class="detail-head">
        <div class="tool-avatar lg" style="--a:${a};--b:${b}">${esc(avatarLetter(tool.name))}</div>
        <div class="detail-head-main">
          <div class="detail-title-row">
            <h2>${esc(tool.name)}</h2>
            ${tool.featured ? '<span class="pill hot">★ 精選</span>' : ''}
            <span class="pill">★ ${tool.rating.toFixed(1)}</span>
          </div>
          <p class="detail-tagline">${esc(tool.tagline)}</p>
          <div class="detail-meta-row">
            <span class="pill">${esc(cat)}</span>
            <span class="pill">${PLATFORM_LABELS[tool.pricing] || tool.pricing}</span>
            <span class="pill">${DIFFICULTY_LABELS[tool.difficulty] || tool.difficulty}</span>
            ${tool.tags.slice(0, 3).map((t) => `<span class="pill">${esc(t.icon)} ${esc(t.name)}</span>`).join('')}
          </div>
        </div>
      </div>
      <div class="detail-actions">
        <a class="btn-primary" href="${esc(tool.url || '#')}" target="_blank" rel="noopener noreferrer">前往官方網站 <span>↗</span></a>
        <button class="btn-outline ${saved ? 'saved' : ''}" type="button" data-detail-bookmark="${esc(tool.slug)}">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="${saved ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8"><path d="M6 4h12v17l-6-4-6 4V4Z"></path></svg>
          ${saved ? '已收藏' : '加入收藏'}
        </button>
        <button class="btn-outline" type="button" data-copy-link>複製連結</button>
      </div>
    </div>
    <div class="detail-body">
      <div class="detail-meta-grid">
        <div><span>Category</span><strong>${esc(cat)}</strong></div>
        <div><span>Pricing</span><strong>${PLATFORM_LABELS[tool.pricing] || tool.pricing}</strong></div>
        <div><span>Difficulty</span><strong>${DIFFICULTY_LABELS[tool.difficulty] || tool.difficulty}</strong></div>
        <div><span>Platforms</span><strong>${esc(tool.platforms.join(' · '))}</strong></div>
      </div>
      <div class="detail-section">
        <h3>這個工具是什麼？</h3>
        <p class="detail-description">${esc(tool.description)}</p>
      </div>
      <div class="detail-section">
        <h3>適合這些情境</h3>
        <ul class="use-list">${useCases}</ul>
      </div>
      <div class="detail-section">
        <h3>優點與限制</h3>
        <div class="pros-cons">
          <div class="pc-card good"><h4>＋ 值得使用的地方</h4><ul>${pros}</ul></div>
          <div class="pc-card bad"><h4>− 需要留意的地方</h4><ul>${cons}</ul></div>
        </div>
      </div>
      <div class="detail-section">
        <h3>標籤座標</h3>
        <div class="alt-chips">${tags}</div>
      </div>
      <div class="detail-section">
        <h3>可以考慮的替代方案</h3>
        <div class="alt-chips">${alts}</div>
      </div>
      <div class="detail-section">
        <h3>同一座標上的其他工具</h3>
        <div class="related-grid">${relatedHtml}</div>
      </div>
      <div class="detail-source">
        <span>SOURCE · ${esc(tool.source || 'manual').toUpperCase()}</span>
        <span>UPDATED · ${formatDate(tool.updatedAt)}</span>
      </div>
    </div>`;
}

function onModalClick(e) {
  const bookmark = e.target.closest('[data-detail-bookmark]');
  if (bookmark) {
    toggleBookmark(bookmark.dataset.detailBookmark);
    renderToolDetail(state.currentTool, state.currentRelated);
    return;
  }
  const copy = e.target.closest('[data-copy-link]');
  if (copy) {
    navigator.clipboard.writeText(location.href).then(() => toast('已複製工具連結', 'success')).catch(() => toast('複製失敗', 'error'));
    return;
  }
  const related = e.target.closest('[data-related]');
  if (related) { openTool(related.dataset.related); return; }
  const tag = e.target.closest('[data-detail-tag]');
  if (tag) {
    closeModal();
    if (!state.tags.includes(tag.dataset.detailTag)) state.tags.push(tag.dataset.detailTag);
    state.page = 1;
    syncUrl();
    loadTools({ reset: true, scroll: true });
    return;
  }
  const alt = e.target.closest('[data-alt]');
  if (alt) {
    closeModal();
    state.q = alt.dataset.alt;
    state.page = 1;
    $('#heroQuery').value = state.q;
    state.sort = 'relevance';
    syncUrl();
    loadTools({ reset: true, scroll: true });
  }
}

function toggleBookmark(slug) {
  if (state.bookmarks.has(slug)) {
    state.bookmarks.delete(slug);
    toast('已移除收藏');
  } else {
    state.bookmarks.add(slug);
    toast('已加入收藏', 'success');
  }
  localStorage.setItem('ta_bookmarks', JSON.stringify([...state.bookmarks]));
  // update visible cards
  $$('[data-bookmark]').forEach((btn) => {
    const saved = state.bookmarks.has(btn.dataset.bookmark);
    btn.classList.toggle('saved', saved);
    btn.title = saved ? '移除收藏' : '加入收藏';
  });
  $$('[data-tool]').forEach((card) => {
    if (card.dataset.tool !== slug) return;
    const btn = $('[data-bookmark]', card);
    if (btn) {
      const saved = state.bookmarks.has(slug);
      btn.classList.toggle('saved', saved);
      btn.title = saved ? '移除收藏' : '加入收藏';
    }
  });
}

/* ---------------- palette ---------------- */
function openPalette() {
  const palette = $('#palette');
  palette.hidden = false;
  document.body.classList.add('no-scroll');
  state.palette.open = true;
  const input = $('#paletteInput');
  input.value = '';
  setTimeout(() => input.focus(), 20);
  renderPalette([], []);
  fetchPalette('');
}

function closePalette() {
  $('#palette').hidden = true;
  if ($('#toolModal').hidden) document.body.classList.remove('no-scroll');
  state.palette.open = false;
  state.palette.items = [];
}

function onPaletteInput(e) {
  const q = e.target.value.trim();
  clearTimeout(state.palette.timer);
  state.palette.timer = setTimeout(() => fetchPalette(q), 170);
}

async function fetchPalette(q) {
  if (!state.palette.open) return;
  const tags = state.allTags.filter((t) => !q || `${t.name} ${t.slug} ${t.description}`.toLowerCase().includes(q.toLowerCase())).slice(0, 5);
  if (!q) {
    renderPalette(state.items.slice(0, 5), tags.slice(0, 5));
    return;
  }
  try {
    const data = await fetchJson(`/api/tools?q=${encodeURIComponent(q)}&limit=6&sort=relevance`);
    renderPalette(data.items, tags);
  } catch {
    renderPalette([], tags);
  }
}

function renderPalette(tools, tags) {
  state.palette.items = [
    ...tools.map((t) => ({ type: 'tool', slug: t.slug, name: t.name, sub: t.tagline, color: t.tags[0]?.color, category: t.category })),
    ...tags.map((t) => ({ type: 'tag', slug: t.slug, name: t.name, sub: t.description, icon: t.icon, color: t.color })),
  ];
  state.palette.selected = 0;
  const box = $('#paletteResults');
  if (!state.palette.items.length) {
    box.innerHTML = '<div class="palette-empty">沒有找到相符的工具或標籤</div>';
    return;
  }
  let html = '';
  if (tools.length) {
    html += '<div class="palette-group-label">工具</div>' + tools.map((t, i) => paletteItem({ type: 'tool', slug: t.slug, name: t.name, sub: t.tagline, category: t.category }, i, t.category)).join('');
  }
  if (tags.length) {
    html += '<div class="palette-group-label">標籤</div>' + tags.map((t, i) => paletteItem({ type: 'tag', slug: t.slug, name: t.name, sub: t.description, icon: t.icon }, tools.length + i)).join('');
  }
  box.innerHTML = html;
  markPaletteSelected();
}

function paletteItem(item, index, cat) {
  const [a, b] = CATEGORY_GRADIENT[cat] || CATEGORY_GRADIENT['其他'];
  const icon = item.type === 'tool'
    ? `<span class="tool-avatar sm" style="--a:${a};--b:${b};width:30px;height:30px;font-size:12px">${esc(avatarLetter(item.name))}</span>`
    : `<span class="tool-avatar sm" style="--a:${safeColor(item.color)};--b:${safeColor(item.color)};width:30px;height:30px;font-size:14px">${esc(item.icon || '🏷️')}</span>`;
  return `<button class="palette-item" type="button" data-index="${index}" data-palette-type="${item.type}" data-value="${esc(item.slug)}">
    ${icon}
    <span class="pi-main"><strong>${esc(item.name)}</strong><span>${esc(item.sub || '')}</span></span>
    <span class="pi-type">${item.type === 'tool' ? '工具' : '標籤'}</span>
  </button>`;
}

function onPaletteClick(e) {
  const item = e.target.closest('[data-palette-type]');
  if (!item) return;
  activatePaletteItem(item.dataset.paletteType, item.dataset.value);
}

function markPaletteSelected() {
  $$('.palette-item').forEach((el, i) => el.classList.toggle('selected', i === state.palette.selected));
}

function activatePaletteItem(type, slug) {
  closePalette();
  if (type === 'tool') {
    openTool(slug);
  } else {
    state.q = '';
    state.tags = [slug];
    state.page = 1;
    $('#heroQuery').value = '';
    syncUrl();
    loadTools({ reset: true, scroll: true });
  }
}

function movePalette(dir) {
  if (!state.palette.items.length) return;
  state.palette.selected = (state.palette.selected + dir + state.palette.items.length) % state.palette.items.length;
  markPaletteSelected();
  const el = $$('.palette-item')[state.palette.selected];
  el?.scrollIntoView({ block: 'nearest' });
}

function onKeydown(e) {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    state.palette.open ? closePalette() : openPalette();
    return;
  }
  if (e.key === 'Escape') {
    if (state.palette.open) return closePalette();
    if (!$('#toolModal').hidden) return closeModal();
    if (document.body.classList.contains('filter-open')) return closeMobileFilters();
  }
  if (state.palette.open) {
    if (e.key === 'ArrowDown') { e.preventDefault(); movePalette(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); movePalette(-1); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      const item = state.palette.items[state.palette.selected];
      if (item) activatePaletteItem(item.type, item.slug);
    }
  }
}

/* ---------------- url ---------------- */
function hydrateStateFromUrl(params) {
  state.q = params.get('q') || '';
  state.tags = params.getAll('tag').filter(Boolean);
  state.pricing = (params.get('pricing') || '').split(',').filter(Boolean);
  state.difficulty = (params.get('difficulty') || '').split(',').filter(Boolean);
  state.platform = params.get('platform') || '';
  state.featured = params.get('featured') === '1';
  state.sort = params.get('sort') || (state.q ? 'relevance' : 'popular');
  state.page = Math.max(1, Number(params.get('page')) || 1);
}

function syncUrl({ tool, push = false } = {}) {
  const params = new URLSearchParams();
  if (state.q) params.set('q', state.q);
  state.tags.forEach((t) => params.append('tag', t));
  if (state.pricing.length) params.set('pricing', state.pricing.join(','));
  if (state.difficulty.length) params.set('difficulty', state.difficulty.join(','));
  if (state.platform) params.set('platform', state.platform);
  if (state.featured) params.set('featured', '1');
  if (state.sort && state.sort !== 'popular') params.set('sort', state.sort);
  if (state.page > 1) params.set('page', String(state.page));
  const currentTool = tool === undefined ? state.currentTool?.slug : tool;
  if (currentTool) params.set('tool', currentTool);
  const next = `${location.pathname}${params.toString() ? `?${params}` : ''}`;
  if (push) history.pushState({}, '', next);
  else history.replaceState({}, '', next);
}

function onPopState() {
  const params = new URLSearchParams(location.search);
  hydrateStateFromUrl(params);
  syncFilterInputs();
  $('#heroQuery').value = state.q;
  loadTools({ reset: true });
  const slug = params.get('tool');
  if (slug) openTool(slug, { push: false });
  else if (!$('#toolModal').hidden) closeModal({ push: false });
}

/* ---------------- helpers ---------------- */
function avatarLetter(name) {
  const trimmed = String(name || '?').trim();
  const first = trimmed[0] || '?';
  return /[a-z]/i.test(first) ? first.toUpperCase() : first;
}

function safeColor(color) {
  return /^#[0-9a-f]{6}$/i.test(String(color || '')) ? color : '#6366f1';
}

function safeParse(value, fallback) {
  try { return JSON.parse(value); } catch { return fallback; }
}

function highlight(text, query) {
  const safe = esc(text);
  const q = String(query || '').trim();
  if (!q) return safe;
  try {
    const pattern = new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'ig');
    return safe.replace(pattern, '<mark style="background:color-mix(in srgb,var(--accent) 55%,transparent);color:inherit;border-radius:3px;padding:0 1px">$1</mark>');
  } catch {
    return safe;
  }
}

function formatDate(value) {
  if (!value) return '—';
  try {
    return new Date(value).toLocaleDateString('zh-TW', { year: 'numeric', month: '2-digit', day: '2-digit' });
  } catch { return '—'; }
}

function toast(message, type = '') {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  $('#toastRoot').appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(6px)';
    el.style.transition = '0.25s';
    setTimeout(() => el.remove(), 260);
  }, 2600);
}
