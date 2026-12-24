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
    'parts-index.json',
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
  assert.match(sitemap, /humidifier-filter\//);
  assert.match(sitemap, /humidifier-filter\/humidifier-filter-dainichi-lookup\//);
  assert.match(sitemap, /humidifier-filter\/humidifier-filter-panasonic-sharp-lookup\//);
  assert.match(sitemap, /robot-vacuum-parts\//);
  assert.match(sitemap, /robot-vacuum-parts\/robot-vacuum-parts-roomba-lookup\//);
  assert.match(sitemap, /robot-vacuum-parts\/robot-vacuum-parts-roborock-eufy-lookup\//);
  assert.match(sitemap, /printer-ink\//);
  assert.match(sitemap, /printer-ink\/printer-ink-epson-canon-lookup\//);
  assert.match(sitemap, /printer-ink\/printer-ink-brother-lookup\//);
  assert.match(sitemap, /shaver-blade\//);
  assert.match(sitemap, /shaver-blade\/shaver-blade-panasonic-lookup\//);
  assert.match(sitemap, /shaver-blade\/shaver-blade-braun-philips-lookup\//);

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

  const humidifier = fs.readFileSync(path.join(DIST, 'humidifier-filter/index.html'), 'utf8');
  assert.doesNotMatch(humidifier, /noindex/);
  assert.match(humidifier, /data-lookup-count>86</);
  assert.match(humidifier, /HD-RXT526/);
  assert.match(humidifier, /H060518/);
  assert.match(humidifier, /FE-KX07D/);
  assert.match(humidifier, /FE-ZKE07/);
  assert.match(humidifier, /HV-T55/);
  assert.match(humidifier, /HV-FH7/);

  const robot = fs.readFileSync(path.join(DIST, 'robot-vacuum-parts/index.html'), 'utf8');
  assert.doesNotMatch(robot, /noindex/);
  assert.match(robot, /data-lookup-count>76</);
  assert.match(robot, /combo j9\+/);
  assert.match(robot, /4648034/);
  assert.match(robot, /Q Revo/);
  assert.match(robot, /SDCD05RR/);
  assert.match(robot, /X10 Pro Omni/);
  assert.match(robot, /T29E80W1/);

  const printer = fs.readFileSync(path.join(DIST, 'printer-ink/index.html'), 'utf8');
  assert.doesNotMatch(printer, /noindex/);
  assert.match(printer, /data-lookup-count>87</);
  assert.match(printer, /EP-988A3/);
  assert.match(printer, /KZR-6CL/);
  assert.match(printer, /TS8930/);
  assert.match(printer, /BCI-330PGBK/);
  assert.match(printer, /DCP-J929N-W\/B/);
  assert.match(printer, /LC511BK/);

  const shaver = fs.readFileSync(path.join(DIST, 'shaver-blade/index.html'), 'utf8');
  assert.doesNotMatch(shaver, /noindex/);
  assert.match(shaver, /data-lookup-count>80</);
  assert.match(shaver, /ES-L650D/);
  assert.match(shaver, /ES9610/);
  assert.match(shaver, /NEVO15010C/);
  assert.match(shaver, /F\/C 96M/);
  assert.match(shaver, /S9987\/30/);
  assert.match(shaver, /SH91\/51/);
  assert.match(shaver, /S5445\/03/);
  assert.match(shaver, /SH50\/51/);

  const lookup = JSON.parse(fs.readFileSync(path.join(DIST, 'data/lookup.json'), 'utf8'));
  assert.equal(lookup.records.length, 678);
  const partsIndex = JSON.parse(fs.readFileSync(path.join(DIST, 'parts-index.json'), 'utf8'));
  assert.equal(partsIndex.records.length, 678);
  assert.ok(partsIndex.records.some((r) => r.model === 'KI-TX100'));
  assert.ok(partsIndex.records.some((r) => r.model === 'MK206SMX'));
  assert.ok(partsIndex.records.some((r) => r.model === 'MC-PJ25A'));
  assert.ok(partsIndex.records.some((r) => r.model === 'HD-RXT526'));
  assert.ok(partsIndex.records.some((r) => r.model === 'HV-T55'));
  assert.ok(partsIndex.records.some((r) => r.model === 'combo j9+'));
  assert.ok(partsIndex.records.some((r) => r.model === 'Q Revo'));
  assert.ok(partsIndex.records.some((r) => r.model === 'X10 Pro Omni'));
  assert.ok(partsIndex.records.some((r) => r.model === 'EP-988A3'));
  assert.ok(partsIndex.records.some((r) => r.model === 'TS8930'));
  assert.ok(partsIndex.records.some((r) => r.model === 'DCP-J929N-W/B'));
  assert.ok(partsIndex.records.some((r) => r.model === 'ES-L650D'));
  assert.ok(partsIndex.records.some((r) => r.model === 'NEVO15010C'));
  assert.ok(partsIndex.records.some((r) => r.model === 'S5445/03'));

  const site = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/site.json'), 'utf8'));
  assert.equal(site.associateTag, 'nexeedparts-22');
  assert.equal(site.affiliateEnabled, true);
  assert.equal(site.rakutenAffiliateId, '');
  assert.equal(site.moshimoAId, '');

  const disclosure = 'Amazonのアソシエイトとして、型番パーツ帳は適格販売により収入を得ています。';
  const prLabel = 'この記事には広告（アフィリエイトリンク）が含まれます。';
  const pagesWithAmazon = [
    'index.html',
    'about/index.html',
    'water-purifier-cartridge/index.html',
    'air-purifier-filter/index.html',
    'vacuum-bag/index.html',
    'toothbrush-head/index.html',
    'humidifier-filter/index.html',
    'robot-vacuum-parts/index.html',
    'printer-ink/index.html',
    'shaver-blade/index.html',
    'water-purifier-cartridge/torayvino-cartridge-lookup/index.html',
    'humidifier-filter/humidifier-filter-dainichi-lookup/index.html',
    'robot-vacuum-parts/robot-vacuum-parts-roomba-lookup/index.html',
    'printer-ink/printer-ink-epson-canon-lookup/index.html',
    'shaver-blade/shaver-blade-panasonic-lookup/index.html',
  ];
  for (const rel of pagesWithAmazon) {
    const html = fs.readFileSync(path.join(DIST, rel), 'utf8');
    assert.match(html, new RegExp(disclosure), `${rel} に Amazonアソシエイト開示がない`);
  }

  for (const rel of [
    'index.html',
    'water-purifier-cartridge/index.html',
    'air-purifier-filter/index.html',
    'vacuum-bag/index.html',
    'toothbrush-head/index.html',
    'humidifier-filter/index.html',
    'robot-vacuum-parts/index.html',
    'water-purifier-cartridge/torayvino-cartridge-lookup/index.html',
    'humidifier-filter/humidifier-filter-dainichi-lookup/index.html',
    'humidifier-filter/humidifier-filter-panasonic-sharp-lookup/index.html',
    'robot-vacuum-parts/robot-vacuum-parts-roomba-lookup/index.html',
    'robot-vacuum-parts/robot-vacuum-parts-roborock-eufy-lookup/index.html',
    'printer-ink/index.html',
    'printer-ink/printer-ink-epson-canon-lookup/index.html',
    'printer-ink/printer-ink-brother-lookup/index.html',
    'shaver-blade/index.html',
    'shaver-blade/shaver-blade-panasonic-lookup/index.html',
    'shaver-blade/shaver-blade-braun-philips-lookup/index.html',
  ]) {
    const html = fs.readFileSync(path.join(DIST, rel), 'utf8');
    assert.match(html, /tag=nexeedparts-22/, `${rel} に nexeedparts-22 の Amazon リンクがない`);
    assert.match(html, /rel="nofollow sponsored noopener noreferrer"/, `${rel} の広告リンク属性が不足`);
    assert.match(html, new RegExp(prLabel), `${rel} に PR 表記がない`);
    assert.doesNotMatch(html, /amazon\.co\.jp\/dp\//, `${rel} に ASIN 直リンクがある`);
    assert.doesNotMatch(html, /hb\.afl\.rakuten\.co\.jp|moshimo\.com|af\.moshimo/i, `${rel} に楽天・もしものリンクがある`);
    assert.doesNotMatch(html, /href=""/, `${rel} に空の href がある`);
    assert.doesNotMatch(html, /tag=(?:&|"|')/, `${rel} に空の Amazon tag がある`);
  }

  const waterHtml = fs.readFileSync(path.join(DIST, 'water-purifier-cartridge/index.html'), 'utf8');
  assert.match(waterHtml, /k=MKC\.SMX&(?:amp;)?tag=nexeedparts-22/);
  assert.match(waterHtml, /compat-card/);
  assert.match(waterHtml, /buy amz/);
  assert.match(waterHtml, /本体型番/);
  assert.match(waterHtml, /class="compat-table__notes"/);

  const topHtml = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
  const topIds = [...topHtml.matchAll(/data-lookup-id="/g)];
  assert.ok(topIds.length >= 8 && topIds.length <= 12, `トップの初期表示件数 ${topIds.length}`);
  assert.ok(topIds.length < 678, 'トップに全678件の生テーブルを出してはいけない');
  assert.match(topHtml, /data-dash/);
  assert.match(topHtml, /data-index="\/parts-index.json"/);
  assert.match(topHtml, /適合パーツを調べる/);
  assert.match(topHtml, /data-quick-model="KI-TX100"/);
  assert.match(topHtml, /data-quick-model="MCK907A"/);
  assert.match(topHtml, /data-quick-model="MK206SMX"/);
  assert.match(topHtml, /data-quick-model="EW-DT88"/);
  assert.match(topHtml, /data-quick-model="MC-PJ25A"/);
  assert.match(topHtml, /id="model-guide"/);
  assert.match(topHtml, /全678件収録/);
  assert.match(topHtml, /8カテゴリ・主要メーカー対応/);
  assert.match(topHtml, /94件/);
  assert.match(topHtml, /81件/);
  assert.match(topHtml, /89件/);
  assert.match(topHtml, /85件/);
  assert.match(topHtml, /86件/);
  assert.match(topHtml, /76件/);
  assert.match(topHtml, /87件/);
  assert.match(topHtml, /80件/);
  assert.match(topHtml, /加湿器フィルター/);
  assert.match(topHtml, /href="\/humidifier-filter\/"/);
  assert.match(topHtml, /ロボット掃除機消耗品/);
  assert.match(topHtml, /href="\/robot-vacuum-parts\/"/);
  assert.match(topHtml, /プリンターインク/);
  assert.match(topHtml, /href="\/printer-ink\/"/);
  assert.match(topHtml, /電気シェーバー替刃/);
  assert.match(topHtml, /href="\/shaver-blade\/"/);
  assert.match(topHtml, /品番指定で買い間違い防止/);
  assert.doesNotMatch(topHtml, /最大10%/);
  assert.match(topHtml, /&copy; 2026 型番パーツ帳/);
  assert.doesNotMatch(topHtml, /Nexeed Lab/);
  assert.match(topHtml, /<p class="copy">&copy; 2026 型番パーツ帳<\/p>/);

  for (const rel of [
    'index.html',
    'about/index.html',
    'privacy/index.html',
    'sitemap/index.html',
    'water-purifier-cartridge/index.html',
    'water-purifier-cartridge/torayvino-cartridge-lookup/index.html',
  ]) {
    const html = fs.readFileSync(path.join(DIST, rel), 'utf8');
    assert.match(html, /class="logo"/, `${rel} に Plan A ロゴがない`);
    assert.match(html, /型番の確認方法/, `${rel} に型番確認リンクがない`);
    assert.match(html, /<p class="copy">&copy; 2026 型番パーツ帳<\/p>/, `${rel} のコピーライトが不正`);
    const footer = html.slice(html.indexOf('<footer'));
    assert.doesNotMatch(footer, /Nexeed Lab|大島 直孝/, `${rel} のフッタに運営者名がある`);
  }

  const articleHtml = fs.readFileSync(
    path.join(DIST, 'water-purifier-cartridge/torayvino-cartridge-lookup/index.html'),
    'utf8',
  );
  assert.match(articleHtml, /id="amazon-parts"/);
  assert.match(articleHtml, /data-amazon-parts-input/);
  assert.match(articleHtml, /href="#amazon-parts"/);
  assert.match(articleHtml, /class="amazon-part-card"/);
  assert.match(articleHtml, /data-models="[^"]*MK206SMX/);
  assert.match(articleHtml, /buy buy--block/);
  const about = fs.readFileSync(path.join(DIST, 'about/index.html'), 'utf8');
  assert.match(about, /Amazonアソシエイト・プログラムに参加しています/);
  assert.doesNotMatch(about, /現時点では各プログラムの識別子が未設定のため、広告リンクは出していません/);
  assert.match(about, /楽天アフィリエイトともしもアフィリエイトの識別子は未設定/);
});

test('契約A3の禁止語を公開UIと記事・データ周辺に置かない', () => {
  const built = spawnSync(process.execPath, ['build.mjs'], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(built.status, 0, built.stderr || built.stdout);
  const prohibited = ['価格', '在庫', '送料', 'セール', '割引', '安い', '¥', '最大10%', '送料無料'];
  const files = [
    ...walk(path.join(DIST)).filter((f) => /\.(html|css|js|json|txt|xml)$/.test(f)),
    ...walk(path.join(ROOT, 'content/articles')),
    ...walk(path.join(ROOT, 'content/pages')),
    ...walk(path.join(ROOT, 'content/categories')),
    path.join(ROOT, 'content/site.json'),
    path.join(ROOT, 'templates/base.html'),
  ];
  for (const file of files) {
    const text = fs.readFileSync(file, 'utf8');
    for (const word of prohibited) {
      assert.equal(text.includes(word), false, `${file} に禁止語「${word}」がある`);
    }
    const yenHits = [...text.matchAll(/円/g)];
    assert.equal(yenHits.length, 0, `${file} に「円」がある`);
  }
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
