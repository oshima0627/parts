import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  affiliateReady,
  amazonProductUrl,
  amazonSearchUrl,
  resolveLinks,
} from '../lib/affiliate.mjs';

const esc = (s) => String(s);

test('IDが空なら検索URLを作らない', () => {
  assert.equal(amazonSearchUrl('フィルター', ''), '');
  assert.equal(amazonProductUrl('NOT-AN-ID', ''), '');
});

test('不正な商品識別子では直リンクを作らない', () => {
  assert.equal(amazonProductUrl('not-an-id', 'tag-present'), '');
});

test('affiliateEnabled=false なら準備完了にしない', () => {
  assert.equal(affiliateReady({ affiliateEnabled: false, associateTag: 'example-22' }), false);
  assert.equal(affiliateReady({ affiliateEnabled: true, associateTag: '' }), false);
});

test('ID未設定の [[LINK]] はプレースホルダになる', () => {
  const html = resolveLinks('[[LINK:部品名::見る]]', { affiliateEnabled: false, associateTag: '' }, esc);
  assert.match(html, /link-todo/);
  assert.doesNotMatch(html, /amazon\.co\.jp/);
});
