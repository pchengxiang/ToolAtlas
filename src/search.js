const norm = (v) => String(v || '').toLowerCase().normalize('NFKC');

const PRICING_LABELS = { free: '免費', freemium: '免費增值', paid: '付費', enterprise: '企業' };
const DIFFICULTY_LABELS = { beginner: '入門', intermediate: '進階', advanced: '專業' };

function matchesList(value, filter) {
  if (!filter) return true;
  const list = Array.isArray(filter) ? filter : String(filter).split(',');
  return list.filter(Boolean).includes(value);
}

export function searchTools(tools, params = {}) {
  const q = String(params.q || '').trim();
  const terms = norm(q)
    .split(/[\s,，、]+/)
    .map((t) => t.trim())
    .filter(Boolean);
  const filterTags = (Array.isArray(params.tags) ? params.tags : String(params.tags || '').split(','))
    .map((t) => String(t).trim())
    .filter(Boolean);
  const pricing = params.pricing ? String(params.pricing).split(',').filter(Boolean) : [];
  const difficulty = params.difficulty ? String(params.difficulty).split(',').filter(Boolean) : [];
  const category = String(params.category || '').trim();
  const platform = norm(params.platform || '').trim();
  const featured = params.featured === '1' || params.featured === true;
  const sort = params.sort || (q ? 'relevance' : 'popular');

  const scored = [];
  for (const tool of tools) {
    if (tool.status !== 'published') continue;
    if (featured && !tool.featured) continue;
    if (category && tool.category !== category) continue;
    if (pricing.length && !matchesList(tool.pricing, pricing)) continue;
    if (difficulty.length && !matchesList(tool.difficulty, difficulty)) continue;
    if (platform && !tool.platforms.some((p) => norm(p).includes(platform))) continue;
    if (filterTags.length && !filterTags.every((slug) => tool.tags.some((t) => t.slug === slug))) continue;

    const tagNames = tool.tags.map((t) => `${t.name} ${t.slug} ${t.description || ''}`).join(' ');
    const fields = [
      { text: norm(tool.name), weight: 60, exact: 140 },
      { text: norm(tool.slug), weight: 45 },
      { text: norm(tool.tagline), weight: 22 },
      { text: norm(tool.description), weight: 8 },
      { text: norm(tool.category), weight: 18 },
      { text: norm(tagNames), weight: 20 },
      { text: norm(tool.useCases.join(' ')), weight: 12 },
      { text: norm(tool.alternatives.join(' ')), weight: 8 },
      { text: norm(tool.platforms.join(' ')), weight: 5 },
    ];
    let score = 0;
    let allFound = true;
    for (const term of terms) {
      let termScore = 0;
      for (const field of fields) {
        if (!field.text) continue;
        if (field.exact && field.text === term) termScore += field.exact;
        else if (field.text.startsWith(term)) termScore += field.weight * 1.4;
        else if (field.text.includes(term)) termScore += field.weight;
      }
      if (termScore === 0) allFound = false;
      score += termScore;
    }
    if (!allFound) continue;
    if (tool.featured) score += 6;
    score += tool.rating * 0.6;
    scored.push({ tool, score });
  }

  if (sort === 'rating') scored.sort((a, b) => b.tool.rating - a.tool.rating || b.score - a.score);
  else if (sort === 'popular') scored.sort((a, b) => b.tool.popularity - a.tool.popularity || b.score - a.score);
  else if (sort === 'newest') scored.sort((a, b) => String(b.tool.createdAt).localeCompare(String(a.tool.createdAt)));
  else if (sort === 'name') scored.sort((a, b) => a.tool.name.localeCompare(b.tool.name, 'zh-Hant'));
  else if (sort === 'views') scored.sort((a, b) => b.tool.views - a.tool.views);
  else scored.sort((a, b) => b.score - a.score || b.tool.popularity - a.tool.popularity);

  const page = Math.max(1, Number(params.page) || 1);
  const limit = Math.min(48, Math.max(1, Number(params.limit) || 12));
  const total = scored.length;
  const items = scored.slice((page - 1) * limit, page * limit).map((x) => x.tool);
  return { items, total, page, limit, pages: Math.max(1, Math.ceil(total / limit)), pricingLabels: PRICING_LABELS, difficultyLabels: DIFFICULTY_LABELS };
}

export { PRICING_LABELS, DIFFICULTY_LABELS };
