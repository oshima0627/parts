import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadAllDatasets, validateDataset } from '../lib/schema.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const FIX = path.join(ROOT, 'test/fixtures');

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

test('公開データセットは空でもスキーマを通る', () => {
  const slugs = ['air-purifier-filter', 'water-purifier-cartridge', 'toothbrush-head', 'vacuum-bag'];
  const datasets = loadAllDatasets(path.join(ROOT, 'content/data'), slugs);
  assert.equal(datasets.length, 4);
  for (const ds of datasets) {
    assert.equal(ds.records.length, 0);
  }
});

test('出典つきのフィクスチャは allowFixture で通る', () => {
  const data = readJson(path.join(FIX, 'valid-dataset.json'));
  const result = validateDataset(data, { file: 'valid-dataset.json', allowFixture: true });
  assert.equal(result.ok, true, result.errors.join('\n'));
});

test('出典のない行は落ちる', () => {
  const data = readJson(path.join(FIX, 'invalid-no-source.json'));
  const result = validateDataset(data, { file: 'invalid-no-source.json', allowFixture: true });
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((e) => e.includes('source')));
});

test('価格・ASIN キーは落ちる', () => {
  const data = readJson(path.join(FIX, 'invalid-forbidden-keys.json'));
  const result = validateDataset(data, { file: 'invalid-forbidden-keys.json', allowFixture: true });
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((e) => e.includes('asin') || e.includes('price')));
});

test('公開データにテスト用語を入れたら落ちる', () => {
  const data = readJson(path.join(FIX, 'valid-dataset.json'));
  const result = validateDataset(data, { file: 'valid-dataset.json', allowFixture: false });
  assert.equal(result.ok, false);
});
