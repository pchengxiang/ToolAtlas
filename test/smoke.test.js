import test from 'node:test';
import assert from 'node:assert/strict';

import { getAllTools, getAllTags, getStats, getPublicMeta, getToolBySlug } from '../src/db.js';
import { searchTools } from '../src/search.js';
import { recommendBundle, buildBundlePlan } from '../src/bundles.js';
import { hashPassword, verifyPassword, signSession, verifySession, parseCookies } from '../src/auth.js';

test('seed data is present', () => {
  const stats = getStats();
  assert.ok(stats.total >= 65, `expected at least 65 tools, got ${stats.total}`);
  assert.ok(stats.tags >= 20 && stats.tags <= 25, `expected 20–25 active tags, got ${stats.tags}`);
  assert.ok(stats.published >= 60);
  assert.ok(stats.avgRating > 0 && stats.avgRating <= 5);
  assert.ok(stats.byCategory.length > 5);
  assert.equal(getPublicMeta().categories.length, 14);
});

test('public tag list is hydrated', () => {
  const tags = getAllTags();
  assert.ok(tags.length >= 20);
  for (const tag of tags) {
    assert.equal(typeof tag.slug, 'string');
    assert.equal(typeof tag.toolCount, 'number');
  }
});

test('keyword search ranks and filters Chinese content', () => {
  const tools = getAllTools();
  const result = searchTools(tools, { q: '自動化', limit: 50 });
  assert.ok(result.total > 0);
  assert.ok(result.items.length > 0);
  assert.ok(result.pages >= 1);

  const figma = searchTools(tools, { q: 'Figma', limit: 5 });
  assert.equal(figma.items[0]?.name, 'Figma');

  const missing = searchTools(tools, { q: 'zzz-not-a-real-tool-zzz' });
  assert.equal(missing.total, 0);
});

test('multi-tag filters use AND semantics', () => {
  const tools = getAllTools();
  const slugs = getAllTags().slice(0, 2).map((t) => t.slug);
  const result = searchTools(tools, { tags: slugs, limit: 50 });
  for (const tool of result.items) {
    for (const slug of slugs) {
      assert.ok(tool.tags.some((t) => t.slug === slug), `${tool.name} should carry ${slug}`);
    }
  }
});

test('pricing, difficulty and pagination filters', () => {
  const tools = getAllTools();
  const free = searchTools(tools, { pricing: 'free', limit: 50 });
  assert.ok(free.items.every((t) => t.pricing === 'free'));

  const page1 = searchTools(tools, { limit: 12, page: 1, sort: 'popular' });
  const page2 = searchTools(tools, { limit: 12, page: 2, sort: 'popular' });
  assert.equal(page1.items.length, 12);
  assert.notEqual(page1.items[0].id, page2.items[0].id);

  const featured = searchTools(tools, { featured: '1', limit: 50 });
  assert.ok(featured.items.every((t) => t.featured));
});

test('published detail lookup works', () => {
  const tool = getToolBySlug('notion');
  assert.equal(tool?.name, 'Notion');
  assert.ok(Array.isArray(tool.tags));
  assert.ok(tool.tags.length > 0);
});

test('bundle recommendation builds a role-based game stack', async () => {
  const plan = buildBundlePlan('我想做一款 2D 獨立遊戲');
  assert.equal(plan.scenario.slug, 'game');
  assert.ok(plan.roles.length >= 5);

  const result = await recommendBundle({ goal: '我想做一款 2D 獨立遊戲', allowGemini: false });
  assert.equal(result.engine, 'local');
  assert.equal(result.scenario.slug, 'game');
  assert.ok(result.items.length >= 5);
  const engine = result.items.find((item) => item.roleId === 'engine');
  assert.ok(['unity', 'godot', 'unreal-engine', 'gamemaker'].includes(engine?.tool.slug), 'should pick a game engine');
  assert.ok(result.items.every((item) => item.tool.slug && item.role && item.reason));
  const slugs = result.items.map((item) => item.tool.slug);
  assert.equal(new Set(slugs).size, slugs.length, 'primary tools should not repeat');
});

test('custom goals use search candidates and expose gaps honestly', async () => {
  const unknown = await recommendBundle({ goal: '我想養一隻袋熊', allowGemini: false });
  assert.equal(unknown.gaps.length, 1);
  assert.equal(unknown.items.length, 0);
  assert.match(unknown.gaps[0].reason, /沒有直接對應|沒有足夠/);
});

test('password hashing verifies without storing plaintext', () => {
  const stored = hashPassword('s3cret-password');
  assert.match(stored, /^scrypt\$/);
  assert.equal(verifyPassword('s3cret-password', stored), true);
  assert.equal(verifyPassword('wrong-password', stored), false);
  assert.equal(verifyPassword('s3cret-password', 'garbage'), false);
});

test('session tokens are signed and reject tampering', () => {
  const secret = 'test-secret';
  const token = signSession(secret, 60_000);
  assert.equal(verifySession(token, secret), true);
  assert.equal(verifySession(token, 'other-secret'), false);
  assert.equal(verifySession(`${token}x`, secret), false);

  const expired = signSession(secret, -1000);
  assert.equal(verifySession(expired, secret), false);
});

test('cookie parsing handles encoded values', () => {
  const cookies = parseCookies('ta_session=abc.def; theme=light; note=%E4%B8%AD%E6%96%87');
  assert.equal(cookies.ta_session, 'abc.def');
  assert.equal(cookies.theme, 'light');
  assert.equal(cookies.note, '中文');
});
