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

test('公開データセットはスキーマを通る', () => {
  const slugs = ['air-purifier-filter', 'water-purifier-cartridge', 'toothbrush-head', 'vacuum-bag', 'humidifier-filter', 'robot-vacuum-parts', 'printer-ink', 'shaver-blade'];
  const datasets = loadAllDatasets(path.join(ROOT, 'content/data'), slugs);
  assert.equal(datasets.length, 8);
  const byCategory = Object.fromEntries(datasets.map((ds) => [ds.category, ds]));
  assert.equal(byCategory['water-purifier-cartridge'].records.length, 94);
  assert.equal(byCategory['air-purifier-filter'].records.length, 81);
  assert.equal(byCategory['vacuum-bag'].records.length, 89);
  assert.equal(byCategory['toothbrush-head'].records.length, 85);
  assert.equal(byCategory['humidifier-filter'].records.length, 86);
  assert.equal(byCategory['robot-vacuum-parts'].records.length, 76);
  assert.equal(byCategory['printer-ink'].records.length, 87);
  assert.equal(byCategory['shaver-blade'].records.length, 80);
  const printer = byCategory['printer-ink'].records;
  assert.equal(printer.filter((rec) => rec.appliance.maker === 'エプソン').length, 30);
  assert.equal(printer.filter((rec) => rec.appliance.maker === 'キヤノン').length, 30);
  assert.equal(printer.filter((rec) => rec.appliance.maker === 'ブラザー').length, 27);
  assert.equal(new Set(printer.map((rec) => rec.source.url)).size, 51);
  for (const rec of printer) {
    assert.equal(rec.source.verifiedOn, '2026-12-24');
    assert.equal(rec.fit, 'compatible');
    assert.equal(rec.consumable.kind, 'genuine');
  }
  const shaver = byCategory['shaver-blade'].records;
  assert.equal(shaver.filter((rec) => rec.appliance.maker === 'パナソニック').length, 28);
  assert.equal(shaver.filter((rec) => rec.appliance.maker === 'ブラウン').length, 30);
  assert.equal(shaver.filter((rec) => rec.appliance.maker === 'フィリップス').length, 22);
  assert.equal(new Set(shaver.map((rec) => rec.source.url)).size, 12);
  for (const rec of shaver) {
    assert.equal(rec.source.verifiedOn, '2026-12-24');
    assert.equal(rec.fit, 'compatible');
    assert.equal(rec.consumable.kind, 'genuine');
  }
  const philipsDual = shaver.filter((rec) => rec.appliance.model === 'S5445/03' || rec.appliance.model === 'S5444/03');
  assert.equal(philipsDual.length, 2);
  for (const rec of philipsDual) {
    assert.equal(rec.consumable.partNumber, 'SH50/51');
    assert.match(rec.notes, /SH30\/51/);
  }
  const discontinued = byCategory['water-purifier-cartridge'].records.filter((rec) =>
    (rec.notes || '').includes('生産終了品'),
  );
  assert.equal(discontinued.length, 12);
  for (const rec of discontinued) {
    assert.equal(rec.fit, 'conditional');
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
