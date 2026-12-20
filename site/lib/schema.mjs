/**
 * 適合データセットの検証。公開してよい行だけを通す。
 * 価格・在庫・ASIN・アフィリエイトIDはスキーマに無く、余分なキーとして落とす。
 */
import fs from 'node:fs';
import path from 'node:path';

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const FORBIDDEN_KEYS = new Set([
  'price',
  'stock',
  'asin',
  'ASIN',
  'affiliateId',
  'associateTag',
  'rakutenAffiliateId',
  'moshimoAId',
]);

const PLACEHOLDER = /TODO|TBD|仮の|サンプル型番|example\.com|placeholder|FIXTURE|TEST-MODEL/i;

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function forbidKeys(obj, trail, errors) {
  if (!isPlainObject(obj) && !Array.isArray(obj)) return;
  if (Array.isArray(obj)) {
    obj.forEach((item, i) => forbidKeys(item, `${trail}[${i}]`, errors));
    return;
  }
  for (const [k, v] of Object.entries(obj)) {
    if (FORBIDDEN_KEYS.has(k)) {
      errors.push(`${trail}.${k}: 価格・在庫・ASIN・アフィリエイトIDはデータセットに置かない`);
    }
    forbidKeys(v, `${trail}.${k}`, errors);
  }
}

function requireString(obj, key, trail, errors) {
  if (typeof obj[key] !== 'string' || !obj[key].trim()) {
    errors.push(`${trail}.${key}: 空でない文字列が必要`);
    return '';
  }
  return obj[key].trim();
}

export function validateDataset(data, { file = 'dataset', allowFixture = false, categorySlugs = null } = {}) {
  const errors = [];
  if (!isPlainObject(data)) {
    return { ok: false, errors: [`${file}: オブジェクトではない`] };
  }
  forbidKeys(data, file, errors);

  if (data.schemaVersion !== 1) errors.push(`${file}: schemaVersion は 1`);
  const category = requireString(data, 'category', file, errors);
  if (categorySlugs && category && !categorySlugs.includes(category)) {
    errors.push(`${file}: 未定義のカテゴリ「${category}」`);
  }
  if (typeof data.updated !== 'string' || !DATE.test(data.updated)) {
    errors.push(`${file}: updated は YYYY-MM-DD`);
  }
  if (!Array.isArray(data.records)) {
    errors.push(`${file}: records は配列`);
    return { ok: errors.length === 0, errors };
  }

  const ids = new Set();
  data.records.forEach((rec, i) => {
    const trail = `${file}.records[${i}]`;
    if (!isPlainObject(rec)) {
      errors.push(`${trail}: オブジェクトではない`);
      return;
    }
    const id = requireString(rec, 'id', trail, errors);
    if (id) {
      if (ids.has(id)) errors.push(`${trail}.id: 重複「${id}」`);
      ids.add(id);
    }
    if (!isPlainObject(rec.appliance)) errors.push(`${trail}.appliance: オブジェクトが必要`);
    else {
      requireString(rec.appliance, 'maker', `${trail}.appliance`, errors);
      requireString(rec.appliance, 'model', `${trail}.appliance`, errors);
    }
    if (!isPlainObject(rec.consumable)) errors.push(`${trail}.consumable: オブジェクトが必要`);
    else {
      const kind = rec.consumable.kind;
      if (kind !== 'genuine' && kind !== 'compatible') {
        errors.push(`${trail}.consumable.kind: genuine か compatible`);
      }
      requireString(rec.consumable, 'maker', `${trail}.consumable`, errors);
      requireString(rec.consumable, 'partNumber', `${trail}.consumable`, errors);
    }
    if (!['compatible', 'not-compatible', 'conditional'].includes(rec.fit)) {
      errors.push(`${trail}.fit: compatible / not-compatible / conditional`);
    }
    if (!isPlainObject(rec.source)) {
      errors.push(`${trail}.source: 一次情報の出典が必要`);
    } else {
      const url = requireString(rec.source, 'url', `${trail}.source`, errors);
      requireString(rec.source, 'title', `${trail}.source`, errors);
      const verifiedOn = rec.source.verifiedOn;
      if (typeof verifiedOn !== 'string' || !DATE.test(verifiedOn)) {
        errors.push(`${trail}.source.verifiedOn: YYYY-MM-DD`);
      }
      if (url && !url.startsWith('https://')) {
        errors.push(`${trail}.source.url: https の公式URLが必要`);
      }
      if (url && /amazon\.|rakuten\.|yahoo\.|kakaku\.com/i.test(url)) {
        errors.push(`${trail}.source.url: 通販サイトは一次情報にしない`);
      }
    }

    if (!allowFixture) {
      const blob = JSON.stringify(rec);
      if (PLACEHOLDER.test(blob)) {
        errors.push(`${trail}: 公開データにプレースホルダやテスト用の語がある`);
      }
    }
  });

  return { ok: errors.length === 0, errors };
}

export function loadAndValidateDataset(file, options = {}) {
  const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
  const result = validateDataset(raw, { ...options, file });
  if (!result.ok) {
    const err = new Error(result.errors.join('\n'));
    err.errors = result.errors;
    throw err;
  }
  return raw;
}

export function loadAllDatasets(dataDir, categorySlugs) {
  const out = [];
  if (!fs.existsSync(dataDir)) return out;
  for (const name of fs.readdirSync(dataDir).sort()) {
    if (!name.endsWith('.json') || name === 'schema.json') continue;
    const file = path.join(dataDir, name);
    const data = loadAndValidateDataset(file, { categorySlugs, allowFixture: false });
    const expected = name.replace(/\.json$/, '');
    if (data.category !== expected) {
      throw new Error(`${file}: ファイル名と category「${data.category}」が一致しない`);
    }
    out.push(data);
  }
  return out;
}

export function flattenRecords(datasets) {
  const rows = [];
  for (const ds of datasets) {
    for (const rec of ds.records) {
      rows.push({
        id: rec.id,
        category: ds.category,
        maker: rec.appliance.maker,
        model: rec.appliance.model,
        applianceName: rec.appliance.name || '',
        kind: rec.consumable.kind,
        consumableMaker: rec.consumable.maker,
        partNumber: rec.consumable.partNumber,
        consumableName: rec.consumable.name || '',
        fit: rec.fit,
        notes: rec.notes || '',
        sourceUrl: rec.source.url,
        sourceTitle: rec.source.title,
        verifiedOn: rec.source.verifiedOn,
      });
    }
  }
  return rows;
}
