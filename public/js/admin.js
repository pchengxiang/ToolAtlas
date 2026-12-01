const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeColor = (c) => (/^#[0-9a-f]{6}$/i.test(String(c || '')) ? c : '#6366f1');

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
const PRICING_LABEL = { free: '免費', freemium: '免費增值', paid: '付費', enterprise: '企業' };
const DIFFICULTY_LABEL = { beginner: '入門', intermediate: '進階', advanced: '專業' };
const STATUS_LABEL = { queued: '排隊中', running: '執行中', done: '已完成', error: '失敗', cancelled: '已取消' };
const PAGE_META = {
  dashboard: ['OVERVIEW', '儀表板'],
  tools: ['CONTENT', '工具管理'],
  tags: ['TAXONOMY', '標籤管理'],
  generate: ['AI PIPELINE', 'Gemini 生成'],
  settings: ['CONFIGURATION', '設定'],
};

const S = {
  booted: false,
  meta: null,
  tags: [],
  settings: null,
  view: 'dashboard',
  toolPage: 1,
  toolLimit: 20,
  toolTotal: 0,
  toolPages: 1,
  tools: [],
  selected: new Set(),
  editingTool: null,
  editingTag: null,
  importFile: null,
  pollTimer: null,
  currentJobId: null,
  lastLogId: 0,
  jobStartedAt: 0,
  jobFinished: true,
  lastJob: null,
};

document.addEventListener('DOMContentLoaded', init);

async function init() {
  initTheme();
  bindEvents();
  try {
    const me = await fetch('/api/admin/me').then((r) => r.json());
    if (me.authenticated) await bootApp();
    else showLogin();
  } catch {
    showLogin();
  }
}

function initTheme() {
  const stored = localStorage.getItem('ta_theme');
  document.documentElement.dataset.theme = stored || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
}
function toggleTheme() {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  localStorage.setItem('ta_theme', next);
}

function bindEvents() {
  $('#loginForm').addEventListener('submit', onLogin);
  $('#logoutBtn').addEventListener('click', onLogout);
  $('#adminThemeToggle').addEventListener('click', toggleTheme);
  $('#sideNav').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-view]');
    if (btn) go(btn.dataset.view);
  });
  $$('[data-goto]').forEach((btn) => btn.addEventListener('click', () => go(btn.dataset.goto)));
  $$('[data-action="new-tool"]').forEach((btn) => btn.addEventListener('click', () => openToolEditor()));
  $$('[data-action="export"]').forEach((btn) => btn.addEventListener('click', exportData));
  $('#exportBtn').addEventListener('click', exportData);

  // mobile sidebar
  $('#mobileMenuBtn').addEventListener('click', () => {
    $('#sidebar').classList.add('open');
    $('#adminApp').classList.add('sidebar-open');
  });
  $('#adminScrim').addEventListener('click', closeSidebar);

  // tools
  let searchTimer;
  $('#toolSearch').addEventListener('input', (e) => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => { S.toolPage = 1; loadAdminTools(e.target.value.trim()); }, 240);
  });
  $('#toolStatusFilter').addEventListener('change', () => { S.toolPage = 1; loadAdminTools(); });
  $('#toolCategoryFilter').addEventListener('change', () => { S.toolPage = 1; loadAdminTools(); });
  $('#newToolBtn').addEventListener('click', () => openToolEditor());
  $('#selectAll').addEventListener('change', (e) => {
    const checked = e.target.checked;
    $$('#toolsTbody input[type="checkbox"][data-id]').forEach((box) => {
      box.checked = checked;
      const id = Number(box.dataset.id);
      if (checked) S.selected.add(id); else S.selected.delete(id);
    });
    renderBulkBar();
  });
  $('#toolsTbody').addEventListener('change', (e) => {
    const box = e.target.closest('input[type="checkbox"][data-id]');
    if (!box) return;
    const id = Number(box.dataset.id);
    box.checked ? S.selected.add(id) : S.selected.delete(id);
    renderBulkBar();
  });
  $('#toolsTbody').addEventListener('click', (e) => {
    const edit = e.target.closest('[data-edit-tool]');
    if (edit) return openToolEditor(Number(edit.dataset.editTool));
    const del = e.target.closest('[data-delete-tool]');
    if (del) return deleteToolById(Number(del.dataset.deleteTool));
    const view = e.target.closest('[data-view-tool]');
    if (view) return window.open(`/?tool=${encodeURIComponent(view.dataset.viewTool)}`, '_blank');
  });
  $('#bulkBar').addEventListener('click', onBulkAction);
  $('#toolsPager').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-page]');
    if (!btn || btn.disabled) return;
    S.toolPage = Number(btn.dataset.page);
    loadAdminTools();
  });
  $('#toolForm').addEventListener('submit', onSaveTool);
  $('#deleteToolBtn').addEventListener('click', () => S.editingTool && deleteToolById(S.editingTool.id));
  $$('[data-close-drawer]').forEach((el) => el.addEventListener('click', closeToolEditor));

  // tags
  $('#newTagBtn').addEventListener('click', () => openTagEditor());
  $('#tagAdminGrid').addEventListener('click', (e) => {
    const edit = e.target.closest('[data-edit-tag]');
    if (edit) return openTagEditor(Number(edit.dataset.editTag));
    const del = e.target.closest('[data-delete-tag]');
    if (del) return deleteTagById(Number(del.dataset.deleteTag));
  });
  $('#tagForm').addEventListener('submit', onSaveTag);
  $('#deleteTagBtn').addEventListener('click', () => S.editingTag && deleteTagById(S.editingTag.id));
  $$('[data-close-tag]').forEach((el) => el.addEventListener('click', closeTagEditor));

  // generate
  $('#saveKeyBtn').addEventListener('click', saveApiKey);
  $('#testKeyBtn').addEventListener('click', testApiKey);
  $('#generateForm').addEventListener('submit', onGenerate);
  $('#cancelJobBtn').addEventListener('click', cancelCurrentJob);
  $('#clearConsole').addEventListener('click', () => { $('#genConsole').innerHTML = '<div class="console-line muted">已清除畫面，任務仍會繼續。</div>'; });
  $('#genConcurrency').addEventListener('input', (e) => { $('#concLabel').textContent = e.target.value; });
  $$('.quick-counts button').forEach((btn) => btn.addEventListener('click', () => {
    $('#genCount').value = btn.dataset.count;
  }));
  $('#genTagPicker').addEventListener('change', (e) => {
    if (!e.target.matches('input[type="checkbox"]')) return;
    const checked = $$('#genTagPicker input:checked');
    if (checked.length > 4) {
      e.target.checked = false;
      toast('最多選擇 4 個優先標籤', 'error');
    }
  });
  $('#jobHistory').addEventListener('click', (e) => {
    const row = e.target.closest('[data-job]');
    if (row) inspectJob(row.dataset.job);
  });

  // settings
  $('#settingsForm').addEventListener('submit', onSaveSettings);
  $('#passwordForm').addEventListener('submit', onChangePassword);
  $('#settingsImportBtn').addEventListener('click', () => $('#importFile').click());
  $('#importBtn').addEventListener('click', () => $('#importFile').click());
  $('#importFile').addEventListener('change', onPickImportFile);
  $('#confirmImportBtn').addEventListener('click', onConfirmImport);
  $$('[data-close-import]').forEach((el) => el.addEventListener('click', () => { $('#importModal').hidden = true; S.importFile = null; $('#importFile').value = ''; }));

  // escape
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!$('#toolDrawer').hidden) return closeToolEditor();
    if (!$('#tagModal').hidden) return closeTagEditor();
    if (!$('#importModal').hidden) { $('#importModal').hidden = true; return; }
    closeSidebar();
  });
}

/* ---------------- auth / bootstrap ---------------- */
function showLogin() {
  $('#loginView').hidden = false;
  $('#adminApp').hidden = true;
  setTimeout(() => $('#loginPassword').focus(), 50);
}

async function onLogin(e) {
  e.preventDefault();
  const btn = $('#loginBtn');
  const errBox = $('#loginError');
  errBox.hidden = true;
  btn.disabled = true;
  btn.textContent = '驗證中…';
  try {
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: $('#loginPassword').value }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || '登入失敗');
    $('#loginPassword').value = '';
    await bootApp();
  } catch (err) {
    errBox.textContent = err.message;
    errBox.hidden = false;
  } finally {
    btn.disabled = false;
    btn.innerHTML = '進入控制台 <span>→</span>';
  }
}

async function onLogout() {
  await fetch('/api/admin/logout', { method: 'POST' });
  stopPolling();
  S.booted = false;
  showLogin();
  toast('已登出後台');
}

async function bootApp() {
  $('#loginView').hidden = true;
  $('#adminApp').hidden = false;
  if (S.booted) return;
  S.booted = true;
  try {
    const [meta, tagData] = await Promise.all([api('/api/meta'), api('/api/admin/tags')]);
    S.meta = meta;
    S.tags = tagData.tags;
    populateCategorySelects();
    renderTagPickers();
    updateNavCounts();
    await loadSettings();
    const hash = location.hash.replace('#', '');
    await go(PAGE_META[hash] ? hash : 'dashboard', { updateHash: false });
  } catch (err) {
    toast(err.message, 'error');
    if (err.message.includes('登入')) showLogin();
  }
}

async function api(path, { method = 'GET', body } = {}) {
  const opts = { method, headers: {} };
  if (body !== undefined) {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(body);
  }
  const res = await fetch(path, opts);
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) {
    S.booted = false;
    showLogin();
    throw new Error('登入狀態已失效，請重新登入');
  }
  if (!res.ok) {
    const err = new Error(data.error || `請求失敗（${res.status}）`);
    err.status = res.status;
    throw err;
  }
  return data;
}

function populateCategorySelects() {
  const options = S.meta.categories.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join('');
  ['#tfCategory', '#genCategory', '#toolCategoryFilter'].forEach((sel) => {
    const el = $(sel);
    if (!el) return;
    const first = sel === '#toolCategoryFilter' ? '<option value="">全部分類</option>' : sel === '#genCategory' ? '<option value="">不限分類</option>' : '';
    el.innerHTML = first + options;
  });
}

function updateNavCounts() {
  const stats = S.meta?.stats;
  if (stats) {
    $('#navToolCount').textContent = stats.tools;
    $('#navTagCount').textContent = stats.tags;
  }
}

/* ---------------- navigation ---------------- */
async function go(view, { updateHash = true } = {}) {
  if (!PAGE_META[view]) view = 'dashboard';
  S.view = view;
  closeSidebar();
  $$('.side-link').forEach((el) => el.classList.toggle('active', el.dataset.view === view));
  $$('.view').forEach((el) => { el.hidden = el.id !== `view-${view}`; });
  const [eyebrow, title] = PAGE_META[view];
  $('#pageEyebrow').textContent = eyebrow;
  $('#pageTitle').textContent = title;
  if (updateHash) history.replaceState({}, '', `#${view}`);
  if (view === 'dashboard') await loadDashboard();
  if (view === 'tools') await loadAdminTools();
  if (view === 'tags') await loadTagsAdmin();
  if (view === 'generate') await loadGenerateView();
  if (view === 'settings') await loadSettingsView();
}
function closeSidebar() {
  $('#sidebar').classList.remove('open');
  $('#adminApp').classList.remove('sidebar-open');
}

/* ---------------- dashboard ---------------- */
async function loadDashboard() {
  try {
    const stats = await api('/api/admin/stats');
    $('#statTotal').textContent = stats.total;
    $('#statPublished').textContent = `已發布 ${stats.published} · 草稿 ${stats.drafts}`;
    $('#statTags').textContent = stats.tags;
    $('#statRating').textContent = stats.avgRating.toFixed(1);
    $('#statFeatured').textContent = `${stats.featured} 個精選 · ${stats.views.toLocaleString()} 次瀏覽`;
    $('#statGemini').textContent = stats.geminiCount;
    $('#statRecent').textContent = `近 7 日新增 ${stats.recent7} 筆`;
    $('#navToolCount').textContent = stats.published;
    $('#navTagCount').textContent = stats.tags;
    const max = Math.max(...stats.byCategory.map((c) => c.count), 1);
    $('#categoryChart').innerHTML = stats.byCategory.map((c) => `
      <div class="bar-row">
        <span title="${esc(c.category)}">${esc(c.category)}</span>
        <div class="bar-track"><div class="bar-fill" style="width:${(c.count / max) * 100}%"></div></div>
        <b>${c.count}</b>
      </div>`).join('') || '<p class="muted" style="font-size:11px">尚無資料</p>';
    $('#recentTools').innerHTML = stats.recentTools.map((tool) => {
      const [a, b] = CATEGORY_GRADIENT[tool.category] || CATEGORY_GRADIENT['其他'];
      return `<button class="recent-item" type="button" data-edit-tool="${tool.id}">
        <span class="tool-avatar sm" style="--a:${a};--b:${b};width:30px;height:30px;font-size:12px">${esc(avatarLetter(tool.name))}</span>
        <span class="info"><strong>${esc(tool.name)}</strong><span>${esc(tool.tagline)}</span></span>
        <time>${formatDate(tool.createdAt, true)}</time>
      </button>`;
    }).join('') || '<p class="muted" style="font-size:11px">尚無資料</p>';
    $('#recentTools').onclick = (e) => {
      const btn = e.target.closest('[data-edit-tool]');
      if (btn) openToolEditor(Number(btn.dataset.editTool));
    };
    $('#topTags').innerHTML = stats.topTags.map((t) => `
      <span class="top-tag" style="border-color:${safeColor(t.color)}44"><span>${esc(t.icon)}</span><b>${esc(t.name)}</b><em>${t.count}</em></span>`).join('');
  } catch (err) {
    toast(err.message, 'error');
  }
}

/* ---------------- tools ---------------- */
async function loadAdminTools(search) {
  const q = search !== undefined ? search : $('#toolSearch').value.trim();
  const status = $('#toolStatusFilter').value;
  const category = $('#toolCategoryFilter').value;
  const params = new URLSearchParams({ page: S.toolPage, limit: S.toolLimit, sort: 'updated' });
  if (q) params.set('q', q);
  if (status) params.set('status', status);
  if (category) params.set('category', category);
  try {
    const data = await api(`/api/admin/tools?${params}`);
    S.tools = data.items;
    S.toolTotal = data.total;
    S.toolPages = data.pages;
    S.selected.clear();
    renderToolsTable();
    renderToolsPager();
    renderBulkBar();
    $('#toolsSummary').textContent = `共 ${data.total} 筆 · 第 ${data.page} / ${data.pages} 頁`;
    $('#selectAll').checked = false;
  } catch (err) {
    toast(err.message, 'error');
  }
}

function renderToolsTable() {
  const tbody = $('#toolsTbody');
  if (!S.tools.length) {
    tbody.innerHTML = '<tr><td colspan="9" class="empty-row">找不到符合條件的工具</td></tr>';
    return;
  }
  tbody.innerHTML = S.tools.map((tool) => {
    const [a, b] = CATEGORY_GRADIENT[tool.category] || CATEGORY_GRADIENT['其他'];
    const tags = tool.tags.slice(0, 3).map((t) => `<span>${esc(t.name)}</span>`).join('');
    return `<tr>
      <td class="check-cell"><input type="checkbox" data-id="${tool.id}" aria-label="選取 ${esc(tool.name)}" ${S.selected.has(tool.id) ? 'checked' : ''} /></td>
      <td>
        <div class="table-tool">
          <span class="tool-avatar sm" style="--a:${a};--b:${b};width:32px;height:32px;font-size:12px">${esc(avatarLetter(tool.name))}</span>
          <div class="info"><strong>${esc(tool.name)}</strong><span>${esc(tool.tagline)}</span></div>
        </div>
      </td>
      <td>${esc(tool.category)}</td>
      <td><div class="table-tags">${tags || '<span>—</span>'}</div></td>
      <td><span class="pricing-pill ${esc(tool.pricing)}">${PRICING_LABEL[tool.pricing] || tool.pricing}</span></td>
      <td class="star-cell">★ ${tool.rating.toFixed(1)}</td>
      <td><span class="status-pill ${esc(tool.status)}">${tool.status === 'published' ? '已發布' : '草稿'}</span></td>
      <td style="color:var(--muted);font-size:10px">${formatDate(tool.updatedAt, true)}</td>
      <td class="actions-cell">
        <div class="row-actions">
          <button class="row-btn" type="button" data-view-tool="${esc(tool.slug)}" title="前台檢視"><svg viewBox="0 0 24 24"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12Z"></path><circle cx="12" cy="12" r="3"></circle></svg></button>
          <button class="row-btn" type="button" data-edit-tool="${tool.id}" title="編輯"><svg viewBox="0 0 24 24"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"></path></svg></button>
          <button class="row-btn danger" type="button" data-delete-tool="${tool.id}" title="刪除"><svg viewBox="0 0 24 24"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"></path></svg></button>
        </div>
      </td>
    </tr>`;
  }).join('');
}

function renderToolsPager() {
  const pager = $('#toolsPager');
  const pages = [];
  const total = S.toolPages;
  const current = S.toolPage;
  pages.push(`<button type="button" data-page="${current - 1}" ${current <= 1 ? 'disabled' : ''}>←</button>`);
  for (let p = 1; p <= total; p++) {
    if (total > 9 && Math.abs(p - current) > 2 && p !== 1 && p !== total) {
      if (p === 2 || p === total - 1) pages.push('<span style="padding:0 4px;color:var(--muted)">…</span>');
      continue;
    }
    pages.push(`<button type="button" data-page="${p}" class="${p === current ? 'active' : ''}">${p}</button>`);
  }
  pages.push(`<button type="button" data-page="${current + 1}" ${current >= total ? 'disabled' : ''}>→</button>`);
  pager.innerHTML = pages.join('');
}

function renderBulkBar() {
  const bar = $('#bulkBar');
  bar.hidden = S.selected.size === 0;
  $('#bulkCount').textContent = `已選 ${S.selected.size} 項`;
}

async function onBulkAction(e) {
  const btn = e.target.closest('[data-bulk]');
  if (!btn) return;
  const action = btn.dataset.bulk;
  const ids = [...S.selected];
  if (!ids.length) return;
  if (action === 'delete' && !confirm(`確定要刪除 ${ids.length} 個工具？此操作無法復原。`)) return;
  try {
    const data = await api('/api/admin/tools/bulk', { method: 'POST', body: { ids, action } });
    toast(`已${action === 'delete' ? '刪除' : '更新'} ${data.affected} 個工具`, 'success');
    S.selected.clear();
    await loadAdminTools();
    await refreshMeta();
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function deleteToolById(id) {
  const tool = S.tools.find((t) => t.id === id) || S.editingTool;
  if (!confirm(`確定要刪除「${tool?.name || '此工具'}」？此操作無法復原。`)) return;
  try {
    await api(`/api/admin/tools/${id}`, { method: 'DELETE' });
    toast('工具已刪除', 'success');
    closeToolEditor();
    await loadAdminTools();
    await refreshMeta();
  } catch (err) {
    toast(err.message, 'error');
  }
}

/* ---------------- tool editor ---------------- */
async function openToolEditor(id) {
  S.editingTool = null;
  $('#toolForm').reset();
  $('#toolId').value = '';
  $('#deleteToolBtn').hidden = true;
  $('#drawerTitle').textContent = id ? '編輯工具' : '新增工具';
  renderTagPickerChecks('#tfTags', []);
  if (id) {
    try {
      const data = await api(`/api/admin/tools/${id}`);
      const tool = data.tool;
      S.editingTool = tool;
      $('#toolId').value = tool.id;
      $('#tfName').value = tool.name;
      $('#tfSlug').value = tool.slug;
      $('#tfTagline').value = tool.tagline;
      $('#tfDescription').value = tool.description;
      $('#tfCategory').value = tool.category;
      $('#tfPricing').value = tool.pricing;
      $('#tfDifficulty').value = tool.difficulty;
      $('#tfRating').value = tool.rating;
      $('#tfPopularity').value = tool.popularity;
      $('#tfStatus').value = tool.status;
      $('#tfUrl').value = tool.url;
      $('#tfPlatforms').value = tool.platforms.join(', ');
      $('#tfFeatured').checked = tool.featured;
      $('#tfUseCases').value = tool.useCases.join('\n');
      $('#tfPros').value = tool.pros.join('\n');
      $('#tfCons').value = tool.cons.join('\n');
      $('#tfAlternatives').value = tool.alternatives.join('\n');
      $('#deleteToolBtn').hidden = false;
      renderTagPickerChecks('#tfTags', tool.tags.map((t) => t.slug));
    } catch (err) {
      toast(err.message, 'error');
      return;
    }
  } else {
    $('#tfRating').value = 4.5;
    $('#tfPopularity').value = 70;
    $('#tfCategory').value = '生產力';
    $('#tfStatus').value = 'published';
    $('#tfPricing').value = 'freemium';
    renderTagPickerChecks('#tfTags', []);
  }
  $('#toolDrawer').hidden = false;
  document.body.classList.add('no-scroll');
  setTimeout(() => $('#tfName').focus(), 60);
}
function closeToolEditor() {
  $('#toolDrawer').hidden = true;
  document.body.classList.remove('no-scroll');
  S.editingTool = null;
}

async function onSaveTool(e) {
  e.preventDefault();
  const id = Number($('#toolId').value) || null;
  const payload = {
    name: $('#tfName').value.trim(),
    slug: $('#tfSlug').value.trim(),
    tagline: $('#tfTagline').value.trim(),
    description: $('#tfDescription').value.trim(),
    category: $('#tfCategory').value,
    pricing: $('#tfPricing').value,
    difficulty: $('#tfDifficulty').value,
    rating: Number($('#tfRating').value),
    popularity: Number($('#tfPopularity').value),
    status: $('#tfStatus').value,
    url: $('#tfUrl').value.trim(),
    platforms: splitList($('#tfPlatforms').value),
    featured: $('#tfFeatured').checked,
    useCases: splitLines($('#tfUseCases').value),
    pros: splitLines($('#tfPros').value),
    cons: splitLines($('#tfCons').value),
    alternatives: splitLines($('#tfAlternatives').value),
    tags: $$('#tfTags input:checked').map((el) => el.value),
    source: S.editingTool?.source || 'manual',
  };
  if (!payload.name) return toast('請填寫工具名稱', 'error');
  const btn = $('#saveToolBtn');
  btn.disabled = true;
  btn.textContent = '儲存中…';
  try {
    if (id) {
      await api(`/api/admin/tools/${id}`, { method: 'PUT', body: payload });
      toast('工具已更新', 'success');
    } else {
      await api('/api/admin/tools', { method: 'POST', body: payload });
      toast('工具已建立', 'success');
    }
    closeToolEditor();
    await loadAdminTools();
    await refreshMeta();
  } catch (err) {
    toast(err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = '儲存工具';
  }
}

function renderTagPickerChecks(container, selected) {
  const set = new Set(selected);
  $(container).innerHTML = S.tags.filter((t) => t.isActive !== false).map((tag) => `
    <label title="${esc(tag.description || '')}">
      <input type="checkbox" value="${esc(tag.slug)}" ${set.has(tag.slug) ? 'checked' : ''} />
      <span>${esc(tag.icon || '🏷️')} ${esc(tag.name)}</span>
    </label>`).join('');
}

/* ---------------- tags ---------------- */
async function loadTagsAdmin() {
  try {
    const data = await api('/api/admin/tags');
    S.tags = data.tags;
    renderTagPickers();
    renderTagsAdmin();
    updateNavCounts();
  } catch (err) {
    toast(err.message, 'error');
  }
}

function renderTagsAdmin() {
  const total = S.tags.length;
  const active = S.tags.filter((t) => t.isActive).length;
  const inRange = total >= 20 && total <= 25;
  $('#tagAdminSummary').textContent = `共 ${total} 個標籤 · ${active} 個啟用 · ${S.tags.reduce((n, t) => n + (t.toolCount || 0), 0)} 個工具關聯`;
  $('#tagHealth').className = `tag-health ${inRange ? '' : 'warn'}`;
  $('#tagHealth').innerHTML = inRange
    ? `<span>✓</span><span>標籤數量 ${total} 個，落在建議的 20–25 個區間，分類粒度良好。</span>`
    : `<span>⚠</span><span>目前有 ${total} 個標籤，建議維持在 20–25 個，避免篩選結果過度碎片化。</span>`;
  $('#tagAdminGrid').innerHTML = S.tags.map((tag) => `
    <div class="tag-admin-card ${tag.isActive ? '' : 'inactive'}" style="--tag-color:${safeColor(tag.color)}">
      <div class="tag-admin-top">
        <span class="tag-admin-icon">${esc(tag.icon || '🏷️')}</span>
        <div class="tag-admin-actions">
          <button class="row-btn" type="button" data-edit-tag="${tag.id}" title="編輯"><svg viewBox="0 0 24 24"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"></path></svg></button>
          <button class="row-btn danger" type="button" data-delete-tag="${tag.id}" title="刪除"><svg viewBox="0 0 24 24"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"></path></svg></button>
        </div>
      </div>
      <h3>${esc(tag.name)}</h3>
      <div class="tag-slug">#${esc(tag.slug)}</div>
      <p>${esc(tag.description || '尚未填寫說明')}</p>
      <div class="tag-admin-foot"><span><b>${tag.toolCount || 0}</b> 個工具</span><span>排序 ${tag.sortOrder}</span></div>
    </div>`).join('');
}

function openTagEditor(id) {
  const tag = id ? S.tags.find((t) => t.id === id) : null;
  S.editingTag = tag || null;
  $('#tagForm').reset();
  $('#tagId').value = tag?.id || '';
  $('#tagModalTitle').textContent = tag ? '編輯標籤' : '新增標籤';
  $('#deleteTagBtn').hidden = !tag;
  $('#tgName').value = tag?.name || '';
  $('#tgSlug').value = tag?.slug || '';
  $('#tgIcon').value = tag?.icon || '';
  $('#tgColor').value = tag?.color || '#6366f1';
  $('#tgSort').value = tag?.sortOrder || S.tags.length + 1;
  $('#tgDescription').value = tag?.description || '';
  $('#tgActive').checked = tag ? tag.isActive : true;
  $('#tagModal').hidden = false;
  document.body.classList.add('no-scroll');
  setTimeout(() => $('#tgName').focus(), 60);
}
function closeTagEditor() {
  $('#tagModal').hidden = true;
  document.body.classList.remove('no-scroll');
  S.editingTag = null;
}

async function onSaveTag(e) {
  e.preventDefault();
  const id = Number($('#tagId').value) || null;
  const payload = {
    name: $('#tgName').value.trim(),
    slug: $('#tgSlug').value.trim(),
    icon: $('#tgIcon').value.trim(),
    color: $('#tgColor').value,
    sortOrder: Number($('#tgSort').value) || 1,
    description: $('#tgDescription').value.trim(),
    isActive: $('#tgActive').checked,
  };
  if (!payload.name) return toast('請填寫標籤名稱', 'error');
  try {
    if (id) await api(`/api/admin/tags/${id}`, { method: 'PUT', body: payload });
    else await api('/api/admin/tags', { method: 'POST', body: payload });
    toast(id ? '標籤已更新' : '標籤已建立', 'success');
    closeTagEditor();
    await loadTagsAdmin();
    await refreshMeta();
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function deleteTagById(id) {
  const tag = S.tags.find((t) => t.id === id);
  if (!confirm(`確定刪除標籤「${tag?.name}」？關聯工具將一併移除此標籤。`)) return;
  try {
    await api(`/api/admin/tags/${id}`, { method: 'DELETE' });
    toast('標籤已刪除', 'success');
    closeTagEditor();
    await loadTagsAdmin();
    await refreshMeta();
  } catch (err) {
    toast(err.message, 'error');
  }
}

/* ---------------- generate ---------------- */
async function loadGenerateView() {
  try {
    if (!S.settings) await loadSettings();
    renderTagPickers();
    $('#genCount').value = S.settings?.defaultCount || 12;
    $('#genConcurrency').value = S.settings?.defaultConcurrency || 4;
    $('#concLabel').textContent = $('#genConcurrency').value;
    const models = S.settings?.models || [];
    $('#genModel').innerHTML = models.map((m) => `<option value="${esc(m.id)}">${esc(m.label)}</option>`).join('');
    $('#genModel').value = S.settings?.geminiModel || 'gemini-3.5-flash-lite';
    renderApiStatus();
    await loadJobHistory();
    const running = localStorage.getItem('ta_running_job');
    if (running && !S.pollTimer) resumeJob(running);
  } catch (err) {
    toast(err.message, 'error');
  }
}

function renderApiStatus() {
  const banner = $('#apiBanner');
  const has = S.settings?.hasApiKey;
  banner.classList.toggle('connected', Boolean(has));
  $('#apiStatusText').textContent = has
    ? `已設定 ${S.settings.maskedApiKey} · 來源：${S.settings.keySource === 'env' ? '環境變數' : '後台設定'}`
    : '尚未設定 API Key。請貼上金鑰，或複製 .env.example 為 .env 設定 GEMINI_API_KEY。';
  $('#apiKeyInput').placeholder = has ? '已設定，貼上新金鑰可覆蓋' : '貼上 Gemini API Key（AIza…）';
}

async function loadSettings(force = false) {
  if (S.settings && !force) return S.settings;
  const [settings, jobs] = await Promise.all([api('/api/admin/settings'), api('/api/admin/jobs?limit=8')]);
  S.settings = settings;
  S.jobs = jobs.jobs;
  renderApiStatus();
  return settings;
}

async function saveApiKey() {
  const key = $('#apiKeyInput').value.trim();
  if (!key) return toast('請先貼上 API Key', 'error');
  try {
    await api('/api/admin/settings', { method: 'PUT', body: { apiKey: key } });
    $('#apiKeyInput').value = '';
    await loadSettings(true);
    renderApiStatus();
    toast('API Key 已儲存', 'success');
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function testApiKey() {
  const btn = $('#testKeyBtn');
  btn.disabled = true;
  btn.textContent = '測試中…';
  try {
    const data = await api('/api/admin/gemini/test', { method: 'POST', body: { model: $('#genModel').value || 'gemini-3.5-flash-lite' } });
    toast(`連線成功，可用模型 ${data.count} 個`, 'success');
  } catch (err) {
    toast(err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = '測試';
  }
}

async function onGenerate(e) {
  e.preventDefault();
  const btn = $('#generateBtn');
  const mode = $('input[name="mode"]:checked').value;
  const payload = {
    mode,
    count: Number($('#genCount').value) || 12,
    concurrency: Number($('#genConcurrency').value) || 4,
    model: $('#genModel').value,
    focus: $('#genFocus').value.trim(),
    category: $('#genCategory').value,
    difficulty: $('#genDifficulty').value,
    tagSlugs: $$('#genTagPicker input:checked').map((el) => el.value),
    overwrite: $('#genOverwrite').checked,
  };
  if (payload.count < 1 || payload.count > 100) return toast('生成數量需介於 1–100', 'error');
  btn.disabled = true;
  btn.innerHTML = '啟動任務中…';
  try {
    const data = await api('/api/admin/generate', { method: 'POST', body: payload });
    toast('生成任務已啟動', 'success');
    startJob(data.job);
    await loadJobHistory();
  } catch (err) {
    toast(err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = '✦ 開始生成';
  }
}

function startJob(job) {
  S.currentJobId = job.id;
  S.lastLogId = 0;
  S.jobStartedAt = Date.now();
  S.jobFinished = false;
  localStorage.setItem('ta_running_job', job.id);
  $('#genConsole').innerHTML = '';
  renderJob(job);
  $('#cancelJobBtn').hidden = false;
  stopPolling();
  pollJob();
  S.pollTimer = setInterval(pollJob, 900);
}

function resumeJob(jobId) {
  S.currentJobId = jobId;
  S.lastLogId = 0;
  S.jobStartedAt = Date.now();
  S.jobFinished = false;
  pollJob();
  S.pollTimer = setInterval(pollJob, 1200);
}

function stopPolling() {
  if (S.pollTimer) clearInterval(S.pollTimer);
  S.pollTimer = null;
}

async function pollJob() {
  if (!S.currentJobId) return stopPolling();
  try {
    const data = await api(`/api/admin/jobs/${S.currentJobId}?after=${S.lastLogId}`);
    S.lastJob = data.job;
    renderJob(data.job);
    appendLogs(data.logs);
    if (['done', 'error', 'cancelled'].includes(data.job.status)) {
      stopPolling();
      S.jobFinished = true;
      localStorage.removeItem('ta_running_job');
      $('#cancelJobBtn').hidden = true;
      toast(`任務${STATUS_LABEL[data.job.status]}：新增 ${data.job.createdCount} 個工具`, data.job.status === 'error' ? 'error' : 'success');
      await loadJobHistory();
      await refreshMeta();
    }
  } catch (err) {
    stopPolling();
    toast(err.message, 'error');
  }
}

function renderJob(job) {
  const badge = $('#jobBadge');
  badge.textContent = job.status === 'running' ? 'RUNNING' : job.status === 'queued' ? 'QUEUED' : job.status.toUpperCase();
  badge.className = `job-badge ${job.status}`;
  const label = { queued: '排隊中', running: '生成中', done: '已完成', error: '失敗', cancelled: '已取消' }[job.status] || job.status;
  $('#jobStatusText').textContent = `${label} · ${job.mode === 'speed' ? '高速生成' : '高量生成'} · ${job.model}`;
  const done = job.completedBatches || 0;
  const total = job.totalBatches || 1;
  const pct = job.status === 'done' ? 100 : Math.min(100, Math.round((done / total) * 100));
  $('#progressFill').style.width = `${pct}%`;
  $('#jobTarget').textContent = job.requested;
  $('#jobCreated').textContent = job.createdCount;
  $('#jobUpdated').textContent = job.updatedCount;
  $('#jobSkipped').textContent = job.skippedCount;
  const start = job.startedAt ? new Date(job.startedAt).getTime() : S.jobStartedAt;
  const end = job.finishedAt ? new Date(job.finishedAt).getTime() : Date.now();
  $('#jobElapsed').textContent = start ? `已耗時 ${formatDuration(end - start)}` : '—';
  $('#cancelJobBtn').hidden = !['queued', 'running'].includes(job.status);
}

function appendLogs(logs) {
  if (!logs?.length) return;
  const box = $('#genConsole');
  const wasBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 40;
  for (const log of logs) {
    S.lastLogId = Math.max(S.lastLogId, log.id);
    const time = new Date(log.createdAt).toLocaleTimeString('zh-TW', { hour12: false });
    const line = document.createElement('div');
    line.className = `console-line ${log.level || 'info'}`;
    line.innerHTML = `<span class="t">${time}</span>${esc(log.message)}`;
    box.appendChild(line);
  }
  while (box.children.length > 300) box.removeChild(box.firstChild);
  if (wasBottom) box.scrollTop = box.scrollHeight;
}

async function cancelCurrentJob() {
  if (!S.currentJobId) return;
  if (!confirm('確定要取消目前的生成任務？已完成的條目會保留。')) return;
  try {
    await api(`/api/admin/jobs/${S.currentJobId}/cancel`, { method: 'POST' });
    toast('已送出取消請求');
    await pollJob();
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function loadJobHistory() {
  try {
    const data = await api('/api/admin/jobs?limit=10');
    S.jobs = data.jobs;
    $('#jobHistory').innerHTML = data.jobs.length ? data.jobs.map((job) => `
      <div class="job-row" data-job="${esc(job.id)}" style="cursor:pointer">
        <span class="job-dot ${esc(job.status)}"></span>
        <div class="info">
          <strong>${job.mode === 'speed' ? '高速' : '高量'} · ${esc(job.model)}</strong>
          <span>${STATUS_LABEL[job.status] || job.status} · ${job.completedBatches}/${job.totalBatches} 批次</span>
        </div>
        <span class="job-count">+${job.createdCount}</span>
        <time>${formatDate(job.createdAt, true)}</time>
      </div>`).join('') : '<p class="muted" style="font-size:11px">尚未有生成任務</p>';
  } catch { /* ignore */ }
}

async function inspectJob(id) {
  S.currentJobId = id;
  S.lastLogId = 0;
  $('#genConsole').innerHTML = '';
  try {
    const data = await api(`/api/admin/jobs/${id}?after=0`);
    S.lastJob = data.job;
    S.jobStartedAt = data.job.startedAt ? new Date(data.job.startedAt).getTime() : Date.now();
    renderJob(data.job);
    appendLogs(data.logs);
    if (['queued', 'running'].includes(data.job.status)) {
      S.jobFinished = false;
      stopPolling();
      S.pollTimer = setInterval(pollJob, 900);
    }
  } catch (err) {
    toast(err.message, 'error');
  }
}

/* ---------------- settings ---------------- */
async function loadSettingsView() {
  try {
    const settings = await loadSettings(true);
    $('#setSiteTitle').value = settings.siteTitle;
    $('#setSiteTagline').value = settings.siteTagline;
    const models = settings.models || [];
    $('#setGeminiModel').innerHTML = models.map((m) => `<option value="${esc(m.id)}">${esc(m.label)}</option>`).join('');
    $('#setGeminiModel').value = settings.geminiModel;
    $('#setDefaultCount').value = settings.defaultCount;
    $('#setDefaultConcurrency').value = settings.defaultConcurrency;
    $('#setAllowNewTags').checked = settings.allowNewTags;
    const note = $('#passwordNote');
    note.className = `security-note ${settings.isDefaultPassword ? 'warn' : ''}`;
    note.textContent = settings.isDefaultPassword
      ? '⚠ 目前仍使用預設密碼，建議立即更改。'
      : '✓ 已使用自訂密碼。';
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function onSaveSettings(e) {
  e.preventDefault();
  try {
    await api('/api/admin/settings', {
      method: 'PUT',
      body: {
        siteTitle: $('#setSiteTitle').value.trim(),
        siteTagline: $('#setSiteTagline').value.trim(),
        geminiModel: $('#setGeminiModel').value,
        defaultCount: Number($('#setDefaultCount').value),
        defaultConcurrency: Number($('#setDefaultConcurrency').value),
        allowNewTags: $('#setAllowNewTags').checked,
      },
    });
    await loadSettings(true);
    await refreshMeta();
    toast('站點設定已儲存', 'success');
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function onChangePassword(e) {
  e.preventDefault();
  const current = $('#currentPassword').value;
  const next = $('#newPassword').value;
  const confirmPw = $('#confirmPassword').value;
  if (next !== confirmPw) return toast('兩次輸入的新密碼不一致', 'error');
  if (next.length < 8) return toast('新密碼至少需要 8 個字元', 'error');
  try {
    await api('/api/admin/settings', { method: 'PUT', body: { currentPassword: current, newPassword: next } });
    $('#passwordForm').reset();
    await loadSettings(true);
    await loadSettingsView();
    toast('密碼已更新', 'success');
  } catch (err) {
    toast(err.message, 'error');
  }
}

function exportData() {
  location.href = '/api/admin/export';
  toast('已開始下載備份檔');
}

function onPickImportFile(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  S.importFile = file;
  $('#importFileName').textContent = file.name;
  $('#importModal').hidden = false;
  document.body.classList.add('no-scroll');
}

async function onConfirmImport() {
  if (!S.importFile) return;
  const mode = $('input[name="importMode"]:checked').value;
  if (mode === 'replace' && !confirm('「取代全部」會先清空所有工具，確定要繼續嗎？請確認已先匯出備份。')) return;
  const btn = $('#confirmImportBtn');
  btn.disabled = true;
  btn.textContent = '匯入中…';
  try {
    const text = await S.importFile.text();
    let data;
    try { data = JSON.parse(text); } catch { throw new Error('檔案不是有效的 JSON'); }
    const result = await api('/api/admin/import', { method: 'POST', body: { data, mode } });
    toast(`匯入完成：新增 ${result.createdTools}、更新 ${result.updatedTools}、標籤 ${result.createdTags}`, 'success');
    $('#importModal').hidden = true;
    document.body.classList.remove('no-scroll');
    S.importFile = null;
    $('#importFile').value = '';
    await refreshMeta();
    if (S.view === 'tools') await loadAdminTools();
    if (S.view === 'tags') await loadTagsAdmin();
  } catch (err) {
    toast(err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = '開始匯入';
  }
}

/* ---------------- shared ---------------- */
async function refreshMeta() {
  try {
    const [meta, tagData] = await Promise.all([api('/api/meta'), api('/api/admin/tags')]);
    S.meta = meta;
    S.tags = tagData.tags;
    updateNavCounts();
    renderTagPickers();
    if (S.view === 'dashboard') await loadDashboard();
  } catch { /* ignore */ }
}

function renderTagPickers() {
  renderTagPickerChecks('#genTagPicker', $$('#genTagPicker input:checked').map((el) => el.value));
  const checkedToolTags = $$('#tfTags input:checked').map((el) => el.value);
  if ($('#toolDrawer').hidden) renderTagPickerChecks('#tfTags', checkedToolTags);
}

function splitLines(value) {
  return String(value || '').split(/[\n,，、;；]+/).map((v) => v.trim()).filter(Boolean);
}
function splitList(value) {
  return String(value || '').split(/[,，、;；\n]+/).map((v) => v.trim()).filter(Boolean);
}
function avatarLetter(name) {
  const first = String(name || '?').trim()[0] || '?';
  return /[a-z]/i.test(first) ? first.toUpperCase() : first;
}
function formatDate(value, withTime = false) {
  if (!value) return '—';
  try {
    const d = new Date(value);
    return d.toLocaleDateString('zh-TW', { month: '2-digit', day: '2-digit' }) + (withTime ? ` ${d.toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit', hour12: false })}` : '');
  } catch { return '—'; }
}
function formatDuration(ms) {
  const sec = Math.max(0, Math.round(ms / 1000));
  if (sec < 60) return `${sec} 秒`;
  return `${Math.floor(sec / 60)} 分 ${sec % 60} 秒`;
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
  }, 2800);
}
