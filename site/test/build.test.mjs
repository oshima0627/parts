import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');

function walk(dir, acc = []) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) walk(full, acc);
    else acc.push(full);
  }
  return acc;
}

test('build が必須ファイルを出し、薄いカテゴリを sitemap から外す', () => {
  const built = spawnSync(process.execPath, ['build.mjs'], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(built.status, 0, built.stderr || built.stdout);

  for (const rel of [
    'index.html',
    'about/index.html',
    'privacy/index.html',
    'sitemap/index.html',
    'sitemap.xml',
    'robots.txt',
    '404.html',
    'styles.css',
    'lookup.js',
    'data/lookup.json',
  ]) {
    assert.ok(fs.existsSync(path.join(DIST, rel)), `missing ${rel}`);
  }

  const sitemap = fs.readFileSync(path.join(DIST, 'sitemap.xml'), 'utf8');
  assert.match(sitemap, /https:\/\/parts\.nexeed-lab\.com\//);
  assert.match(sitemap, /water-purifier-cartridge\//);
  assert.match(sitemap, /water-purifier-cartridge\/torayvino-cartridge-lookup\//);
  assert.match(sitemap, /water-purifier-cartridge\/cleansui-panasonic-cartridge-lookup\//);
  assert.match(sitemap, /air-purifier-filter\//);
  assert.match(sitemap, /air-purifier-filter\/sharp-filter-lookup\//);
  assert.match(sitemap, /air-purifier-filter\/panasonic-daikin-filter-lookup\//);
  assert.match(sitemap, /vacuum-bag\//);
  assert.match(sitemap, /vacuum-bag\/panasonic-vacuum-bag-lookup\//);
  assert.match(sitemap, /vacuum-bag\/hitachi-mitsubishi-vacuum-bag-lookup\//);
  assert.match(sitemap, /toothbrush-head\//);
  assert.match(sitemap, /toothbrush-head\/doltz-brush-head-lookup\//);
  assert.match(sitemap, /toothbrush-head\/pocket-slim-doltz-brush-lookup\//);

  const cat = fs.readFileSync(path.join(DIST, 'air-purifier-filter/index.html'), 'utf8');
  assert.doesNotMatch(cat, /noindex/);
  assert.match(cat, /data-lookup-count>81</);
  assert.match(cat, /KI-TX100/);
  assert.match(cat, /F-ZXJV90/);
  assert.match(cat, /KAFP114A4/);

  const water = fs.readFileSync(path.join(DIST, 'water-purifier-cartridge/index.html'), 'utf8');
  assert.doesNotMatch(water, /noindex/);
  assert.match(water, /data-lookup-count>94</);
  assert.match(water, /MK206SMX/);
  assert.match(water, /TK-CJ24C1/);

  const vacuum = fs.readFileSync(path.join(DIST, 'vacuum-bag/index.html'), 'utf8');
  assert.doesNotMatch(vacuum, /noindex/);
  assert.match(vacuum, /data-lookup-count>89</);
  assert.match(vacuum, /MC-PJ25A/);
  assert.match(vacuum, /AMC-S5/);
  assert.match(vacuum, /GP-2000FS/);
  assert.match(vacuum, /MP-9A/);

  const brush = fs.readFileSync(path.join(DIST, 'toothbrush-head/index.html'), 'utf8');
  assert.doesNotMatch(brush, /noindex/);
  assert.match(brush, /data-lookup-count>85</);
  assert.match(brush, /EW-DT88/);
  assert.match(brush, /EW0800/);
  assert.match(brush, /EW-DS42/);
  assert.match(brush, /EW-DM63/);

  const lookup = JSON.parse(fs.readFileSync(path.join(DIST, 'data/lookup.json'), 'utf8'));
  assert.equal(lookup.records.length, 349);
});

test('リポジトリの公開コンテンツに捏造の商品識別子や価格を置かない', () => {
  const roots = [
    path.join(ROOT, 'content'),
    path.join(ROOT, '..', 'docs'),
    path.join(ROOT, '..', 'specs'),
  ];
  const files = roots.flatMap((dir) => (fs.existsSync(dir) ? walk(dir) : []));
  const asin = /\bB0[0-9A-Z]{8}\b/;
  const yen = /¥\s*\d|\d[\d,]*\s*円/;
  for (const file of files) {
    if (file.endsWith('.gitkeep')) continue;
    const text = fs.readFileSync(file, 'utf8');
    assert.doesNotMatch(text, asin, `${file} に商品識別子らしき文字列がある`);
    if (!file.endsWith('privacy.md') && !file.endsWith('about.md')) {
      assert.doesNotMatch(text, yen, `${file} に価格らしき表記がある`);
    }
  }
});
