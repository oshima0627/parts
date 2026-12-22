import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  affiliateReady,
  amazonProductUrl,
  amazonSearchUrl,
  moshimoSearchUrl,
  rakutenSearchUrl,
  resolveAmazonLink,
  resolveLinks,
} from '../lib/affiliate.mjs';

const esc = (s) => String(s);

test('IDが空なら検索URLを作らない', () => {
  assert.equal(amazonSearchUrl('フィルター', ''), '');
  assert.equal(amazonProductUrl('NOT-AN-ID', ''), '');
  assert.equal(rakutenSearchUrl('フィルター', ''), '');
  assert.equal(moshimoSearchUrl('フィルター', ''), '');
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

test('nexeedparts-22 の検索URLは部品番号と tag を付ける', () => {
  assert.equal(
    amazonSearchUrl('MKC.SMX', 'nexeedparts-22'),
    'https://www.amazon.co.jp/s?k=MKC.SMX&tag=nexeedparts-22',
  );
  assert.equal(
    amazonSearchUrl('F-ZXJV90', 'nexeedparts-22'),
    'https://www.amazon.co.jp/s?k=F-ZXJV90&tag=nexeedparts-22',
  );
});

test('有効時の Amazon リンクは検索URLと sponsored 属性を持つ', () => {
  const html = resolveAmazonLink(
    'AMC-S5',
    'Amazonで見る',
    { affiliateEnabled: true, associateTag: 'nexeedparts-22' },
    esc,
  );
  assert.match(html, /href="https:\/\/www\.amazon\.co\.jp\/s\?k=AMC-S5&tag=nexeedparts-22"/);
  assert.match(html, /rel="nofollow sponsored noopener noreferrer"/);
  assert.match(html, /target="_blank"/);
  assert.doesNotMatch(html, /\/dp\//);
  assert.doesNotMatch(html, /rakuten|moshimo|hb\.afl/i);
  assert.match(html, /class="buy"/);
});

test('Amazon リンクの class を呼び出し側で足せる', () => {
  const html = resolveAmazonLink(
    'AMC-S5',
    'Amazonで見る',
    { affiliateEnabled: true, associateTag: 'nexeedparts-22' },
    esc,
    'buy buy--block',
  );
  assert.match(html, /class="buy buy--block"/);
});

test('楽天・もしものIDが空ならリンクHTMLを組み立てる材料が無い', () => {
  assert.equal(rakutenSearchUrl('EW0800', ''), '');
  assert.equal(moshimoSearchUrl('EW0800', 'a-id-present'), '');
});
