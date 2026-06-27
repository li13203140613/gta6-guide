import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const htmlPath = path.join(root, 'index.html');
const allowedCredibilityLabels = [
  '官方已确认',
  '待官方发布',
  '推测或待验证',
  '待补充',
];

function readHtml() {
  assert.ok(fs.existsSync(htmlPath), 'index.html must exist in the project root');
  return fs.readFileSync(htmlPath, 'utf8');
}

function tagMatches(html, tagName) {
  return [...html.matchAll(new RegExp(`<${tagName}\\b[\\s\\S]*?<\\/${tagName}>`, 'gi'))].map((m) => m[0]);
}

function sectionById(html, id) {
  const pattern = new RegExp(`<section\\b(?=[^>]*\\bid=["']${id}["'])[^>]*>[\\s\\S]*?<\\/section>`, 'i');
  const match = html.match(pattern);
  assert.ok(match, `section#${id} must exist`);
  return match[0];
}

function stripTags(input) {
  return input.replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function hasAnyCredibilityLabel(fragment) {
  return allowedCredibilityLabels.some((label) => fragment.includes(label));
}

const requiredSections = [
  { id: 'hero', name: 'Hero' },
  { id: 'guide-categories', name: '攻略分类' },
  { id: 'beginner-guide', name: '新手指南' },
  { id: 'map-regions', name: '地图/区域' },
  { id: 'characters-missions', name: '角色/任务' },
  { id: 'money-guide', name: '赚钱攻略' },
  { id: 'vehicles-weapons', name: '载具/武器' },
  { id: 'faq', name: 'FAQ' },
  { id: 'disclaimer', name: '免责声明/版权边界' },
];

const strategySectionIds = [
  'guide-categories',
  'beginner-guide',
  'map-regions',
  'characters-missions',
  'money-guide',
  'vehicles-weapons',
  'faq',
];

test('static page exposes the required SEO document structure', () => {
  const html = readHtml();
  assert.match(html, /<html\b[^>]*lang=["']zh-CN["']/i, 'html lang should be zh-CN');
  assert.match(html, /<meta\b[^>]*name=["']viewport["'][^>]*content=["'][^"']*width=device-width/i, 'viewport meta must be mobile-first');
  assert.match(html, /<title>[^<]*GTA6[^<]*<\/title>/i, 'title must mention GTA6');
  assert.match(html, /<meta\b[^>]*name=["']description["'][^>]*content=["'][^"']{50,}["']/i, 'description meta must be present and descriptive');
  assert.equal(tagMatches(html, 'h1').length, 1, 'page must have exactly one H1');
  assert.ok(tagMatches(html, 'h2').length >= 8, 'page must have a reasonable H2 hierarchy');
});

test('static page contains all nine PRD content modules with matching anchors', () => {
  const html = readHtml();
  for (const section of requiredSections) {
    const fragment = sectionById(html, section.id);
    assert.ok(stripTags(fragment).includes(section.name.split('/')[0]), `${section.name} section should be visibly labelled`);
    assert.match(html, new RegExp(`href=["']#${section.id}["']`, 'i'), `navigation must link to #${section.id}`);
  }
});

test('every guide module labels content credibility and avoids unconfirmed facts', () => {
  const html = readHtml();
  for (const id of strategySectionIds) {
    const fragment = sectionById(html, id);
    assert.ok(hasAnyCredibilityLabel(fragment), `section#${id} must include an allowed credibility label`);
  }
  for (const label of allowedCredibilityLabels) {
    assert.ok(html.includes(label), `page should demonstrate the credibility label: ${label}`);
  }
  assert.match(html, /待官方发布|推测或待验证|待补充/, 'unconfirmed GTA6 content must be marked as pending/speculative/incomplete');
  assert.doesNotMatch(html, /一定会|必定|真实完整地图|全部任务列表|最强武器属性|最快刷钱/i, 'copy must not present unconfirmed mechanics as settled facts');
});

test('FAQ and legal boundary are explicit and usable without external assets', () => {
  const html = readHtml();
  const faq = sectionById(html, 'faq');
  assert.ok((faq.match(/<details\b/gi) || []).length >= 4, 'FAQ should use at least four native details items');
  assert.ok((faq.match(/<summary\b/gi) || []).length >= 4, 'FAQ details should have summaries');
  assert.match(faq, /FAQPage|常见问题|问答/, 'FAQ section should be recognizable');

  const disclaimer = sectionById(html, 'disclaimer');
  assert.match(disclaimer, /非官方/i, 'disclaimer must say this is unofficial');
  assert.match(disclaimer, /Rockstar|Take-Two/i, 'disclaimer must mention Rockstar or Take-Two boundary');
  assert.match(disclaimer, /未授权|版权|商标/i, 'disclaimer must mention authorization/copyright/trademark boundary');

  const externalAssetAttrs = [...html.matchAll(/\b(?:src|href)=["']([^"']+)["']/gi)]
    .map((m) => m[1])
    .filter((value) => /^(?:https?:)?\/\//i.test(value));
  assert.deepEqual(externalAssetAttrs, [], 'static MVP must not depend on external images, fonts, scripts, or stylesheets');
});

test('static page provides a root favicon to avoid default browser favicon 404', () => {
  const faviconPath = path.join(root, 'favicon.ico');
  assert.ok(fs.existsSync(faviconPath), 'favicon.ico must exist at the project root so /favicon.ico returns 200');
  const favicon = fs.readFileSync(faviconPath);
  assert.ok(favicon.length > 0, 'favicon.ico must not be empty');
  assert.deepEqual([...favicon.subarray(0, 4)], [0, 0, 1, 0], 'favicon.ico must use the ICO file header');
});
