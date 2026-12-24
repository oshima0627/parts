// content/articles/*.md → dist/<slug>/index.html
// content/pages/*.md    → dist/<slug>/index.html
// content/data/*.json   → カテゴリの逆引き表 と dist/data/*.json
//
// 依存は marked のみ。フレームワークは入れていない。
// 実行: node build.mjs   （出力先 dist/ は .gitignore 済み）

import fs from 'node:fs';
import path from 'node:path';
import { marked } from 'marked';
import { flattenRecords, loadAllDatasets } from './lib/schema.mjs';
import { affiliateReady, amazonSearchUrl, resolveAmazonLink, resolveLinks } from './lib/affiliate.mjs';

const ROOT = import.meta.dirname;
const DIST = path.join(ROOT, 'dist');

const site = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/site.json'), 'utf8'));
const baseTpl = fs.readFileSync(path.join(ROOT, 'templates/base.html'), 'utf8');

const ORIGIN = site.origin.replace(/\/$/, '');
const catName = (slug) => site.categories.find((c) => c.slug === slug)?.name;
const categorySlugs = site.categories.map((c) => c.slug);

const CAT_UI = {
  'air-purifier-filter': { short: '空気清浄機', icon: 'air', makers: 'シャープ・ダイキン・パナソニック' },
  'water-purifier-cartridge': { short: '浄水器', icon: 'water', makers: '東レ・クリンスイ・パナソニック' },
  'toothbrush-head': { short: '電動歯ブラシ', icon: 'brush', makers: 'パナソニック ドルツ' },
  'vacuum-bag': { short: '掃除機', icon: 'vacuum', makers: 'パナソニック・日立・三菱電機' },
  'humidifier-filter': { short: '加湿器', icon: 'humidifier', makers: 'ダイニチ・パナソニック・シャープ' },
  'robot-vacuum-parts': { short: 'ロボット掃除機', icon: 'robot', makers: 'アイロボット・Roborock・Anker Eufy' },
  'printer-ink': { short: 'プリンター', icon: 'printer', makers: 'エプソン・キヤノン・ブラザー' },
  'shaver-blade': { short: 'シェーバー', icon: 'shaver', makers: 'パナソニック・ブラウン・フィリップス' },
};

const PICKUP_IDS = [
  'sharp-ki-tx100-fz-e100df',
  'daikin-mck907a-kafp114a4',
  'panasonic-f-vxw90-f-zxtp90',
  'toray-mk206smx-mkc-smx',
  'cleansui-cp012-cpc5w',
  'panasonic-tk-cj01-tk-cj24c1',
  'panasonic-ew-dt88-ew0800',
  'panasonic-ew-dt88-ew0801',
  'panasonic-mc-pj25a-amc-s5',
  'hitachi-cv-kp300r-gp-2000fs',
  'mitsubishi-tc-fd2f-mp-9',
  'sharp-ki-tx100-fz-e100hf',
];

const QUICK_MODELS = ['KI-TX100', 'MCK907A', 'MK206SMX', 'EW-DT88', 'MC-PJ25A'];

const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function icon(name, size = 18, color = 'currentColor', sw = 2) {
  const P = {
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    air: '<rect x="5" y="3" width="14" height="18" rx="3"/><path d="M8 8h8M8 11h8M9 16h6"/><circle cx="12" cy="18.5" r=".7" fill="CUR"/>',
    water: '<path d="M12 3s6 6.8 6 11a6 6 0 1 1-12 0c0-4.2 6-11 6-11z"/><path d="M9.5 14.5a2.5 2.5 0 0 0 2.5 2.5"/>',
    brush: '<path d="M6 21 15 12"/><path d="M14 6 18 10"/><path d="m15 5 3-2 3 3-2 3"/><path d="M13 7 17 11"/>',
    vacuum: '<rect x="5" y="5" width="14" height="15" rx="2"/><circle cx="12" cy="12" r="3.5"/><path d="M9 5V3h6v2"/>',
    humidifier: '<path d="M8 20h8a3 3 0 0 0 3-3v-5H5v5a3 3 0 0 0 3 3z"/><path d="M9 12V8.5A3 3 0 0 1 12 5.5 3 3 0 0 1 15 8.5V12"/><path d="M8 3.5c.6.7.6 1.6 0 2.3M12 2.8c.6.7.6 1.6 0 2.3M16 3.5c.6.7.6 1.6 0 2.3"/>',
    robot: '<circle cx="12" cy="13" r="7.5"/><circle cx="12" cy="13" r="2.4"/><path d="M12 5.5V3.8"/><circle cx="12" cy="3.2" r=".7" fill="CUR"/><path d="M7.2 18.8 5.8 21M16.8 18.8 18.2 21"/>',
    printer: '<path d="M7 8V4h10v4"/><rect x="4" y="8" width="16" height="8" rx="1.5"/><path d="M7 16h10v4H7z"/><path d="M8 12h2"/>',
    shaver: '<rect x="7" y="2.5" width="10" height="6.2" rx="1.4"/><path d="M9 4.6h6M9 6.6h6"/><path d="M12 8.7v2.1"/><rect x="8" y="10.8" width="8" height="10.2" rx="2.2"/><path d="M10.4 15.4h3.2"/>',
    check: '<path d="m5 12 4.5 4.5L19 7"/>',
    shield: '<path d="M12 3 5 6v6c0 4.5 3 7.8 7 9 4-1.2 7-4.5 7-9V6l-7-3z"/><path d="m9 12 2 2 4-4"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    ext: '<path d="M14 5h5v5M10 14 19 5M19 14v5H5V5h5"/>',
    barcode: '<path d="M4 6v12M7 6v12M10 6v12M14 6v12M17 6v12M20 6v12"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v18H6.5A2.5 2.5 0 0 1 4 18.5z"/><path d="M8 7h8M8 11h6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  };
  const p = P[name].replace('CUR', color);
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
}

function parseFrontMatter(raw) {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) throw new Error('front matter がありません');
  const meta = {};
  for (const line of m[1].split(/\r?\n/)) {
    if (!line.trim()) continue;
    const i = line.indexOf(':');
    if (i < 0) throw new Error(`front matter の書式が不正: ${line}`);
    meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  return { meta, body: raw.slice(m[0].length) };
}

const render = (tpl, vars) => tpl.replace(/\{\{(\w+)\}\}/g, (_, k) => (k in vars ? vars[k] : ''));

const adsOn = affiliateReady(site);
const amazonOn = adsOn && Boolean(site.associateTag);

const disclosureHtml = adsOn ? `<p class="disclosure">${esc(site.affiliateDisclosure)}</p>` : '';

const analyticsHtml = site.webAnalyticsToken
  ? `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token":"${site.webAnalyticsToken}"}'></script>`
  : '';

function assertNoRawEmphasis(html, file) {
  const m = html.match(/.{0,40}\*\*.{0,40}/);
  if (m) {
    throw new Error(
      `${file}: 太字記法が解釈されずに残っています（CommonMark の flanking ルール）。` +
        ` 該当箇所: ${m[0]}` +
        ' / 対処: 閉じの ** が約物（」。、）の直後に来ないよう、「です。」等を強調の内側に入れる',
    );
  }
}

function assertNoLazyBlockquote(body, file) {
  const lines = body.split(/\r?\n/);
  for (let i = 0; i < lines.length - 1; i += 1) {
    const cur = lines[i].trimStart();
    const next = lines[i + 1].trimStart();
    if (!cur.startsWith('>')) continue;
    if (!next || next.startsWith('>') || next.startsWith('#') || next.startsWith('|') || next.startsWith('```')) continue;
    throw new Error(
      `${file}:${i + 2}: 引用の直後に空行がないので、この行が引用の中に入ってしまう → ${next.slice(0, 40)}` +
        ' / 対処: 引用と本文のあいだに空行を1つ入れる',
    );
  }
}

const wrapTables = (html) =>
  html.replace(/<table>/g, '<div class="table-wrap"><table>').replace(/<\/table>/g, '</table></div>');

const wrapFigures = (html) =>
  html.replace(
    /<p>(<img src="([^"]+)" alt="([^"]*)"[^>]*>)<\/p>/g,
    (_, img, src, alt) =>
      `<figure class="fig"><img src="${src}" alt="${alt}" loading="lazy" decoding="async">` +
      (alt ? `<figcaption>${alt}</figcaption>` : '') +
      '</figure>',
  );

function addHeadingIds(html) {
  const headings = [];
  let n = 0;
  const out = html.replace(/<h([23])>([\s\S]*?)<\/h\1>/g, (_, lvl, inner) => {
    n += 1;
    headings.push({ level: Number(lvl), id: `s${n}`, text: inner.replace(/<[^>]+>/g, '').trim() });
    return `<h${lvl} id="s${n}">${inner}</h${lvl}>`;
  });
  return { html: out, headings };
}

function tocList(headings) {
  const parts = ['<ol>'];
  let subOpen = false;
  for (const h of headings) {
    if (h.level === 2) {
      if (subOpen) {
        parts.push('</ol></li>');
        subOpen = false;
      }
      parts.push(`<li><a href="#${h.id}">${esc(h.text)}</a></li>`);
    } else {
      if (!subOpen) {
        parts.push(parts.pop().replace(/<\/li>$/, ''), '<ol>');
        subOpen = true;
      }
      parts.push(`<li><a href="#${h.id}">${esc(h.text)}</a></li>`);
    }
  }
  if (subOpen) parts.push('</ol></li>');
  parts.push('</ol>');
  return parts.join('');
}

const hasToc = (headings) => headings.filter((h) => h.level === 2).length >= 3;

function shareButtons(title, url) {
  const t = encodeURIComponent(title);
  const u = encodeURIComponent(url);
  const items = [
    ['X', `https://x.com/intent/tweet?text=${t}&url=${u}`],
    ['Facebook', `https://www.facebook.com/sharer/sharer.php?u=${u}`],
    ['はてブ', `https://b.hatena.ne.jp/entry/panel/?url=${u}&title=${t}`],
    ['LINE', `https://social-plugins.line.me/lineit/share?url=${u}`],
  ];
  return `<div class="share"><p class="share__title">この記事をシェア</p><ul>${items
    .map(([label, href]) => `<li><a href="${href}" target="_blank" rel="noopener nofollow">${label}</a></li>`)
    .join('')}</ul></div>`;
}

function writeFile(rel, contents) {
  const full = path.join(DIST, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, contents);
}

function copyDir(from, to) {
  if (!fs.existsSync(from)) return;
  fs.cpSync(from, to, { recursive: true });
}

function readDocs(dir) {
  const full = path.join(ROOT, dir);
  if (!fs.existsSync(full)) return [];
  return fs
    .readdirSync(full)
    .filter((f) => f.endsWith('.md'))
    .sort()
    .map((file) => {
      const { meta, body } = parseFrontMatter(fs.readFileSync(path.join(full, file), 'utf8'));
      for (const key of ['title', 'description', 'slug', 'published', 'updated']) {
        if (!meta[key]) throw new Error(`${file}: front matter に ${key} がありません`);
      }
      const slug = meta.slug.replace(/^\/|\/$/g, '');
      return { ...meta, file, slug, body, url: `${ORIGIN}/${slug}/` };
    });
}

function readCategoryLead(slug) {
  const p = path.join(ROOT, 'content/categories', `${slug}.md`);
  if (!fs.existsSync(p)) return '';
  const parsed = addHeadingIds(wrapTables(marked.parse(fs.readFileSync(p, 'utf8'))));
  assertNoRawEmphasis(parsed.html, `content/categories/${slug}.md`);
  return resolveLinks(parsed.html, site, esc);
}

function extractHttpsUrls(text) {
  return [...text.matchAll(/https:\/\/[^\s)>\]]+/g)].map((m) => m[0].replace(/[.,;]+$/, ''));
}

function assertArticleSources(article) {
  if (!article.verified || !/^\d{4}-\d{2}-\d{2}$/.test(article.verified)) {
    throw new Error(`${article.file}: 記事には front matter の verified: YYYY-MM-DD が必要`);
  }
  const urls = extractHttpsUrls(article.body);
  if (!urls.length) {
    throw new Error(`${article.file}: メーカー公式一次情報の https URL が本文にない`);
  }
  for (const url of urls) {
    if (/amazon\.|rakuten\.|yahoo\.|kakaku\.com/i.test(url)) {
      throw new Error(`${article.file}: 通販サイトを一次情報にしてはいけない → ${url}`);
    }
  }
  return urls;
}

function citationBlock(urls, verified) {
  const items = urls
    .map((url) => `<li><a href="${esc(url)}" rel="noopener" target="_blank">${esc(url)}</a></li>`)
    .join('');
  return (
    `<aside class="sources">` +
    `<h2>一次情報</h2>` +
    `<p>この記事の適合に関する記述は、次のメーカー公式ページで確認しています。確認日: <time datetime="${esc(verified)}">${esc(verified)}</time></p>` +
    `<ul>${items}</ul>` +
    `</aside>`
  );
}

const FIT_LABEL = {
  compatible: '適合',
  'not-compatible': '非適合',
  conditional: '条件付き',
};

const KIND_LABEL = {
  genuine: '純正',
  compatible: '互換',
};

function lookupAttrs(r) {
  return (
    `data-lookup-row data-lookup-id="${esc(r.id)}" data-model="${esc(r.model)}" ` +
    `data-part="${esc(r.partNumber)}" data-maker="${esc(r.maker)}" data-name="${esc(r.consumableName || '')}"`
  );
}

function amazonCta(part, className = 'buy buy--block amz') {
  return amazonOn ? resolveAmazonLink(part, 'Amazonで見る', site, esc, className) : '';
}

function partCardHtml(r, { compact = false } = {}) {
  const notes = !compact && r.notes ? `<p class="part-card__meta">${esc(r.notes)}</p>` : '';
  const cta = amazonCta(r.partNumber, 'buy amz');
  return (
    `<article class="part-card compat-card" ${lookupAttrs(r)}>` +
    `<div class="part-card__main">` +
    `<div class="part-card__top">` +
    `<span class="mktag">${esc(r.maker)}</span>` +
    `<span class="model">${esc(r.model)}</span>` +
    `<span class="fit">${icon('check', 11, '#047857', 2.6)}公式確認済・${esc(KIND_LABEL[r.kind] || r.kind)}・${esc(FIT_LABEL[r.fit] || r.fit)}</span>` +
    `</div>` +
    `<div class="partline"><span class="partcode">${esc(r.partNumber)}</span><span>${esc(r.consumableName || '')}</span></div>` +
    notes +
    `<p class="part-card__meta"><a href="${esc(r.sourceUrl)}" rel="noopener" target="_blank">${esc(r.sourceTitle)}</a>` +
    ` <time datetime="${esc(r.verifiedOn)}">確認日 ${esc(r.verifiedOn)}</time></p>` +
    `</div>` +
    cta +
    `</article>`
  );
}

function lookupCardsHtml(records) {
  return `<div class="compat-cards part-list">${records.map((r) => partCardHtml(r)).join('')}</div>`;
}

function makerChipsHtml(records) {
  const makers = [...new Set(records.map((r) => r.maker).filter(Boolean))];
  if (makers.length < 2) return '';
  return (
    `<div class="maker-chips" role="group" aria-label="メーカーで絞り込む">` +
    `<button type="button" class="qchip on" data-maker-chip="" aria-pressed="true">すべて</button>` +
    makers
      .map(
        (maker) =>
          `<button type="button" class="qchip" data-maker-chip="${esc(maker)}" aria-pressed="false">${esc(maker)}</button>`,
      )
      .join('') +
    `</div>`
  );
}

function lookupTableHtml(records, { categorySlug = '' } = {}) {
  if (!records.length) {
    return (
      `<div class="lookup" data-lookup>` +
      `<p class="lookup__empty">公式一次情報で確認した適合データは、まだ掲載していません。確認できた行だけを、出典URLと確認日つきで追加します。</p>` +
      `</div>`
    );
  }
  const rows = records
    .map(
      (r) =>
        `<tr ${lookupAttrs(r)}>` +
        `<td><span class="compat-table__maker">${esc(r.maker)}</span><span class="compat-table__model">${esc(r.model)}</span></td>` +
        `<td><span class="partcode">${esc(r.partNumber)}</span> ${esc(r.consumableName || '')}<span class="compat-table__meta">${esc(KIND_LABEL[r.kind] || r.kind)} ／ ${esc(r.consumableMaker)}</span></td>` +
        `<td>${esc(FIT_LABEL[r.fit] || r.fit)}</td>` +
        `<td class="compat-table__notes">${r.notes ? esc(r.notes) : '—'}</td>` +
        `<td><a href="${esc(r.sourceUrl)}" rel="noopener" target="_blank">${esc(r.sourceTitle)}</a>` +
        `<span class="compat-table__date">${esc(r.verifiedOn)}</span></td>` +
        (amazonOn ? `<td class="compat-table__cta">${amazonCta(r.partNumber, 'buy buy--table amz')}</td>` : '') +
        `</tr>`,
    )
    .join('');
  return (
    `<div class="lookup" data-lookup>` +
    makerChipsHtml(records) +
    `<label class="lookup__label visually-hidden" for="lookup-${esc(categorySlug || 'all')}">本体型番で絞り込む</label>` +
    `<p class="lookup__meta">表示 <span data-lookup-count>${records.length}</span> / ${records.length} 件</p>` +
    `<p class="lookup__empty" data-lookup-empty hidden>一致する型番はありません。</p>` +
    lookupCardsHtml(records) +
    `<div class="table-wrap table-wrap--lookup"><table class="compat-table">` +
    `<thead><tr><th>本体</th><th>消耗品・品番</th><th>判定</th><th>備考</th><th>出典</th>${
      amazonOn ? '<th class="compat-table__cta">Amazon</th>' : ''
    }</tr></thead>` +
    `<tbody>${rows}</tbody></table></div>` +
    `</div>`
  );
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function mentionedPartNumbers(body, records) {
  const unique = [...new Set(records.map((r) => r.partNumber).filter(Boolean))].sort(
    (a, b) => b.length - a.length || (a < b ? -1 : 1),
  );
  const found = [];
  for (const part of unique) {
    const re = new RegExp(`(^|[^A-Za-z0-9])${escapeRegExp(part)}(?![A-Za-z0-9])`);
    if (re.test(body)) found.push(part);
  }
  return found.sort((a, b) => (a < b ? -1 : 1));
}

function modelsForPart(part, records) {
  return [...new Set(records.filter((r) => r.partNumber === part).map((r) => r.model).filter(Boolean))];
}

function articleAmazonSearchHtml(article) {
  if (!amazonOn) return '';
  const records = allRecords.filter((r) => r.category === article.category);
  const parts = mentionedPartNumbers(article.body, records);
  if (!parts.length) return '';
  const items = parts
    .map((part) => {
      const models = modelsForPart(part, records);
      const modelText = models.length ? models.join(' / ') : '';
      return (
        `<li class="amazon-part-card" data-amazon-part data-part="${esc(part)}" data-models="${esc(models.join(' '))}">` +
        `<p class="amazon-part-card__id">${esc(part)}</p>` +
        (modelText ? `<p class="amazon-part-card__models">本体型番 ${esc(modelText)}</p>` : '') +
        amazonCta(part) +
        `</li>`
      );
    })
    .join('');
  return (
    `<section class="affiliate-search" id="amazon-parts" data-amazon-parts>` +
    `<h2>部品番号でAmazonを探す</h2>` +
    `<p>適合の根拠は上の公式ページです。下のリンクは、この記事に出した部品番号でのAmazon検索です。商品ページへの直リンクは置いていません。</p>` +
    `<label class="lookup__label" for="amazon-parts-filter">本体型番・部品番号で絞り込む</label>` +
    `<input class="lookup__input" id="amazon-parts-filter" data-amazon-parts-input type="search" inputmode="text" autocomplete="off" placeholder="本体型番・部品番号">` +
    `<p class="lookup__meta">表示 <span data-amazon-parts-count>${parts.length}</span> / ${parts.length} 件</p>` +
    `<p class="lookup__empty" data-amazon-parts-empty hidden>一致する部品はありません。</p>` +
    `<ul class="amazon-part-list">${items}</ul>` +
    `</section>`
  );
}

function insertAmazonJump(html, enabled) {
  if (!enabled) return html;
  const jump =
    `<p class="amazon-jump"><a href="#amazon-parts">部品番号でAmazonを探す</a> — 本体型番か部品番号で絞り込めます。</p>`;
  const marker = '</table></div>';
  const idx = html.indexOf(marker);
  if (idx >= 0) {
    const at = idx + marker.length;
    return html.slice(0, at) + jump + html.slice(at);
  }
  const p = html.indexOf('</p>');
  if (p >= 0) return html.slice(0, p + 4) + jump + html.slice(p + 4);
  return jump + html;
}

function prNoticeHtml() {
  return adsOn
    ? `<p class="pr-notice">${esc(site.prLabel)}</p>`
    : `<p class="pr-notice pr-notice--pending">現在このページに広告リンクはありません（アフィリエイトID未設定）。</p>`;
}

function prCardHtml() {
  if (!amazonOn) return '';
  const href = amazonSearchUrl('FZ-E100DF', site.associateTag);
  return (
    `<aside class="pr-card">` +
    `<div class="pr-card__top"><span class="pr-card__svc">Amazonで純正品番を探す</span><span class="prl">PR</span></div>` +
    `<span class="deal">品番指定で買い間違い防止</span>` +
    `<h2>交換用フィルター・カートリッジを型番から確認</h2>` +
    `<p>Amazon公式の検索で、公式一次情報の純正品番をそのまま探せます。適合の根拠は各メーカー公式ページです。</p>` +
    `<a class="cta" href="${esc(href)}" rel="nofollow sponsored noopener noreferrer" target="_blank">対象パーツをAmazonで見る ${icon('arrow', 13, '#fff', 2.3)}</a>` +
    `</aside>`
  );
}

function modelGuideHtml() {
  return (
    `<section class="guide" id="model-guide">` +
    `<h2>${icon('book', 14, '#2563eb', 2.2)} 型番シールの確認場所</h2>` +
    `<p>本体型番は機種ごとに記載場所が異なります。本体の表示と取扱説明書を照らし合わせて確認してください。</p>` +
    `<ul>` +
    `<li>空気清浄機：本体の側面・背面などの表示と取扱説明書</li>` +
    `<li>浄水器：本体の表示と取扱説明書</li>` +
    `<li>電動歯ブラシ：本体の表示と取扱説明書</li>` +
    `<li>掃除機：本体の表示と取扱説明書</li>` +
    `</ul>` +
    `</section>`
  );
}

function articleLinksHtml(list) {
  if (!list.length) return '';
  return (
    `<nav class="article-links" aria-label="逆引き記事">` +
    `<h2>逆引き記事</h2>` +
    `<ul>${list.map((a) => `<li><a href="/${a.slug}/">${esc(a.title)}</a></li>`).join('')}</ul>` +
    `</nav>`
  );
}

function categoryIndexState(category, articles, records) {
  const articleCount = articles.filter((a) => a.category === category.slug).length;
  const recordCount = records.filter((r) => r.category === category.slug).length;
  const hasVerified = articleCount > 0 || recordCount > 0;
  const thin = recordCount === 0 && articleCount < 2;
  return { articleCount, recordCount, hasVerified, thin };
}

function commandSearchHtml({ inputId, inputAttr, placeholder, submitLabelFull, submitLabelShort }) {
  return (
    `<form class="cmd" ${inputAttr === 'data-dash-input' ? 'data-dash-search' : ''} role="search">` +
    icon('search', 19, '#2563eb', 2.3) +
    `<input id="${esc(inputId)}" ${inputAttr} type="search" inputmode="text" autocomplete="off" placeholder="${esc(placeholder)}">` +
    `<button class="btn" type="submit"><span class="btn-label-full">${esc(submitLabelFull)}</span><span class="btn-label-short">${esc(submitLabelShort)}</span></button>` +
    `</form>`
  );
}

function homeHeroHtml(total, latest) {
  const chips = QUICK_MODELS.map(
    (model, i) =>
      `<button type="button" class="qchip${i === 0 ? '' : ''}" data-quick-model="${esc(model)}" aria-pressed="false">${esc(model)}</button>`,
  ).join('');
  return (
    `<section class="hero">` +
    `<div class="hero__inner">` +
    `<div class="hero-top">` +
    `<span class="eyebrow">${icon('shield', 13, '#2563eb', 2.2)} メーカー公式の一次情報のみで適合確認</span>` +
    `<div class="trust"><span>${icon('check', 13, '#059669', 2.5)}全${total}件収録</span><span>${icon('clock', 13, '#2563eb', 2.2)}最終確認 ${esc(latest)}</span></div>` +
    `</div>` +
    `<h1>本体の<em>型番</em>から、適合する消耗品を1秒で逆引き。</h1>` +
    `<p class="sub">家電の本体型番や部品番号を入れるだけで、メーカー公式適合表で確認できた純正・互換品番だけを即表示します。</p>` +
    commandSearchHtml({
      inputId: 'dash-search',
      inputAttr: 'data-dash-input',
      placeholder: '例：KI-TX100 / MCK907A / FZ-E100DF / パナソニック',
      submitLabelFull: '適合パーツを調べる',
      submitLabelShort: '検索',
    }) +
    `<div class="quick"><span>よく検索される型番：</span>${chips}</div>` +
    `</div></section>`
  );
}

function categoryHeroHtml(category, records) {
  const ui = CAT_UI[category.slug] || { short: category.name };
  return (
    `<section class="hero">` +
    `<div class="hero__inner">` +
    `<div class="hero-top">` +
    `<span class="eyebrow">${icon('shield', 13, '#2563eb', 2.2)} メーカー公式の一次情報のみで適合確認</span>` +
    `<div class="trust"><span>${icon('check', 13, '#059669', 2.5)}適合${records.length}件</span></div>` +
    `</div>` +
    `<h1>${esc(ui.short)}の本体<em>型番</em>から適合を逆引き。</h1>` +
    `<p class="sub">${esc(category.description || '')}</p>` +
    commandSearchHtml({
      inputId: `lookup-${category.slug}`,
      inputAttr: 'data-lookup-input',
      placeholder: '本体型番・メーカー・部品番号',
      submitLabelFull: '適合パーツを調べる',
      submitLabelShort: '検索',
    }) +
    `</div></section>`
  );
}

// ---------------------------------------------------------------- build

fs.mkdirSync(DIST, { recursive: true });
for (const entry of fs.readdirSync(DIST)) {
  try {
    fs.rmSync(path.join(DIST, entry), { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  } catch (err) {
    console.warn(`clean: dist/${entry} を削除できませんでした（${err.code}）。上書きで続行します。`);
  }
}

marked.setOptions({ gfm: true, breaks: false });

const datasets = loadAllDatasets(path.join(ROOT, 'content/data'), categorySlugs);
const allRecords = flattenRecords(datasets);
const articles = readDocs('content/articles');
const pages = readDocs('content/pages');

for (const a of articles) {
  if (!a.category) throw new Error(`${a.file}: front matter に category がありません`);
  if (!catName(a.category)) throw new Error(`${a.file}: 未定義のカテゴリ「${a.category}」`);
  a.sourceUrls = assertArticleSources(a);
}

const byRecent = [...articles].sort((a, b) =>
  a.published === b.published ? (a.slug < b.slug ? -1 : 1) : a.published < b.published ? 1 : -1,
);

const latestUpdated = [
  ...articles.map((a) => a.updated),
  ...pages.map((p) => p.updated),
  ...datasets.map((d) => d.updated),
  ...allRecords.map((r) => r.verifiedOn),
].reduce((max, d) => (d > max ? d : max), '2026-12-20');

const indexableCategories = site.categories.filter((c) => {
  const state = categoryIndexState(c, articles, allRecords);
  return state.hasVerified && !state.thin;
});
const showCategoryNav = site.categories.length >= 2;

const headerNavItems = showCategoryNav
  ? site.categories.map((c) => ({ path: `/${c.slug}/`, label: CAT_UI[c.slug]?.short || c.name }))
  : [];

const navHtml =
  headerNavItems.map((n) => `<a href="${n.path}">${esc(n.label)}</a>`).join('') +
  `<a class="pillbtn" href="/#model-guide">型番の確認方法</a>`;
const fnavHtml = site.nav.map((n) => `<a href="${n.path}">${esc(n.label)}</a>`).join('');

const side = (inner) => (inner ? `<aside class="l-side">${inner}</aside>` : '');

function widget(title, inner, cls = '') {
  return `<div class="widget${cls ? ' ' + cls : ''}"><p class="widget__title">${esc(title)}</p>${inner}</div>`;
}

function postListHtml(list, cls = '') {
  if (!list.length) return '<p>まだありません。</p>';
  return `<ul class="${cls}">${list
    .map(
      (a) =>
        `<li><a href="/${a.slug}/">${esc(a.title)}</a><time datetime="${esc(a.published)}">${esc(a.published)}</time></li>`,
    )
    .join('')}</ul>`;
}

const categoryWidget = widget(
  'カテゴリー',
  `<ul>${site.categories
    .map((c) => {
      const n = articles.filter((a) => a.category === c.slug).length;
      const r = allRecords.filter((row) => row.category === c.slug).length;
      return `<li><a href="/${c.slug}/">${esc(c.name)}</a><time>${n}記事 / 適合${r}件</time></li>`;
    })
    .join('')}</ul>`,
);

const aboutWidget = widget(
  'このサイトについて',
  `<p>${esc(site.description)}</p><p class="widget__more"><a href="/about/">運営者情報と情報検証ポリシー →</a></p>`,
);

const snsHtml = site.xHandle
  ? `<p class="sns"><a href="https://x.com/${encodeURIComponent(site.xHandle)}" rel="me noopener" target="_blank">X @${esc(site.xHandle)}</a></p>`
  : '';

const lookupScript = '<script src="/lookup.js" defer></script>';

const common = {
  lang: site.lang,
  siteName: esc(site.name),
  tagline: esc(site.tagline),
  nav: navHtml,
  fnav: fnavHtml,
  robots: '',
  disclosure: disclosureHtml,
  sns: snsHtml,
  analytics: analyticsHtml,
  lookupScript,
  ogImage: ORIGIN + site.defaultOgImage,
  logoMark: icon('barcode', 17, '#fff', 2.2),
  menuIcon: icon('menu', 20, '#334155'),
  associateTag: amazonOn ? esc(site.associateTag) : '',
  affiliateOn: amazonOn ? '1' : '0',
  hero: '',
  bodyClass: '',
  sidebar: '',
};

function crumbs(items) {
  const parts = items.map((it, i) =>
    i === items.length - 1 ? `<span>${esc(it.label)}</span>` : `<a href="${it.path}">${esc(it.label)}</a>`,
  );
  return `<nav class="crumbs" aria-label="パンくずリスト">${parts.join(' › ')}</nav>`;
}

function breadcrumbLd(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.label,
      ...(it.path ? { item: ORIGIN + it.path } : {}),
    })),
  };
}

function articleCards(list) {
  if (!list.length) return '<p>記事はまだありません。</p>';
  return `<ul class="article-list">${list
    .map(
      (a) =>
        `<li><a class="article-list__link" href="/${a.slug}/">` +
        `<span class="article-list__body">` +
        `<span class="article-list__cat">${esc(catName(a.category))}</span>` +
        `<span class="article-list__title">${esc(a.title)}</span>` +
        `<span class="article-list__desc">${esc(a.description)}</span>` +
        `<time datetime="${esc(a.published)}">${esc(a.published)}</time>` +
        `</span></a></li>`,
    )
    .join('')}</ul>`;
}

function pickupRecords() {
  const byId = new Map(allRecords.map((r) => [r.id, r]));
  const picked = PICKUP_IDS.map((id) => byId.get(id)).filter(Boolean);
  if (picked.length !== PICKUP_IDS.length) {
    const missing = PICKUP_IDS.filter((id) => !byId.has(id));
    throw new Error(`ピックアップ行が見つかりません: ${missing.join(', ')}`);
  }
  for (const model of QUICK_MODELS) {
    if (!allRecords.some((r) => r.model === model)) {
      throw new Error(`クイック検索の型番がデータにありません: ${model}`);
    }
  }
  return picked;
}

// ---- 記事ページ

for (const a of articles) {
  assertNoLazyBlockquote(a.body, a.file);
  const parsed = addHeadingIds(wrapFigures(wrapTables(marked.parse(a.body))));
  assertNoRawEmphasis(parsed.html, a.file);
  const html = resolveLinks(parsed.html, site, esc);
  const cname = catName(a.category);
  const trail = [
    { path: '/', label: 'ホーム' },
    { path: `/${a.category}/`, label: cname },
    { label: a.title },
  ];

  const inCat = articles.filter((x) => x.category === a.category);
  const related = [
    ...inCat.filter((x) => x.slug !== a.slug),
    ...byRecent.filter((x) => x.category !== a.category),
  ].slice(0, 5);

  const prNotice = prNoticeHtml();
  const amazonSearch = articleAmazonSearchHtml(a);

  writeFile(
    `${a.slug}/index.html`,
    render(baseTpl, {
      ...common,
      bodyClass: 'page-article',
      title: `${esc(a.title)} | ${esc(site.name)}`,
      description: esc(a.description),
      canonical: a.url,
      ogType: 'article',
      ogImage: ORIGIN + (a.ogImage || a.eyecatch || site.defaultOgImage),
      jsonLd: JSON.stringify([
        {
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: a.title,
          description: a.description,
          image: ORIGIN + (a.ogImage || a.eyecatch || site.defaultOgImage),
          datePublished: a.published,
          dateModified: a.updated,
          articleSection: cname,
          inLanguage: site.lang,
          mainEntityOfPage: { '@type': 'WebPage', '@id': a.url },
          author: { '@type': 'Person', name: site.author, url: `${ORIGIN}/about/` },
          publisher: { '@type': 'Organization', name: site.name },
        },
        breadcrumbLd(trail),
      ]),
      breadcrumb: crumbs(trail),
      sidebar: side(
        (hasToc(parsed.headings) ? widget('目次', `<div class="toc toc--side">${tocList(parsed.headings)}</div>`, 'widget--toc') : '') +
          aboutWidget +
          widget('新着記事', postListHtml(byRecent.slice(0, 5))) +
          categoryWidget,
      ),
      content:
        `<article class="post">` +
        `<p class="cat-label"><a href="/${a.category}/">${esc(cname)}</a></p>` +
        `<h1>${esc(a.title)}</h1>` +
        `<p class="dates"><time datetime="${esc(a.published)}">公開 ${esc(a.published)}</time>${
          a.updated !== a.published ? ` ／ <time datetime="${esc(a.updated)}">更新 ${esc(a.updated)}</time>` : ''
        }</p>` +
        prNotice +
        (hasToc(parsed.headings) ? `<nav class="toc toc--inline"><p class="toc__title">目次</p>${tocList(parsed.headings)}</nav>` : '') +
        insertAmazonJump(html, Boolean(amazonSearch)) +
        citationBlock(a.sourceUrls, a.verified) +
        amazonSearch +
        shareButtons(a.title, a.url) +
        (related.length
          ? `<section class="related"><h2 class="related__title">関連記事</h2>${postListHtml(related, 'related__list')}</section>`
          : '') +
        `</article>`,
      year: '2026',
    }),
  );
}

// ---- 固定ページ

for (const p of pages) {
  const parsed = addHeadingIds(wrapFigures(wrapTables(marked.parse(p.body))));
  assertNoRawEmphasis(parsed.html, p.file);
  const pageTrail = [{ path: '/', label: 'ホーム' }, { label: p.title }];

  writeFile(
    `${p.slug}/index.html`,
    render(baseTpl, {
      ...common,
      bodyClass: 'page-static',
      title: `${esc(p.title)} | ${esc(site.name)}`,
      description: esc(p.description),
      canonical: p.url,
      ogType: 'website',
      jsonLd: JSON.stringify([
        {
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          name: p.title,
          description: p.description,
          url: p.url,
          inLanguage: site.lang,
        },
        breadcrumbLd(pageTrail),
      ]),
      breadcrumb: crumbs(pageTrail),
      sidebar: side(aboutWidget + widget('新着記事', postListHtml(byRecent.slice(0, 5))) + categoryWidget),
      content: `<article class="post"><h1>${esc(p.title)}</h1><p class="dates"><time datetime="${esc(p.updated)}">更新 ${esc(p.updated)}</time></p>${resolveLinks(parsed.html, site, esc)}</article>`,
      year: '2026',
    }),
  );
}

// ---- カテゴリーページ

for (const c of site.categories) {
  const list = byRecent.filter((a) => a.category === c.slug);
  const records = allRecords.filter((r) => r.category === c.slug);
  const url = `${ORIGIN}/${c.slug}/`;
  const catTrail = [{ path: '/', label: 'ホーム' }, { label: c.name }];
  const lead = readCategoryLead(c.slug);
  const state = categoryIndexState(c, articles, allRecords);
  const noindex = !state.hasVerified || state.thin;

  writeFile(
    `${c.slug}/index.html`,
    render(baseTpl, {
      ...common,
      bodyClass: 'page-category',
      title: `${esc(c.title || `${c.name}の適合を調べる`)} | ${esc(site.name)}`,
      description: esc(c.description || `${c.name}について、メーカー公式の一次情報で確認した適合を逆引きします。`),
      canonical: url,
      ogType: 'website',
      jsonLd: JSON.stringify([
        {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: `${c.name}の適合`,
          url,
          inLanguage: site.lang,
        },
        breadcrumbLd(catTrail),
      ]),
      breadcrumb: crumbs(catTrail),
      robots: noindex ? '<meta name="robots" content="noindex,follow">' : '',
      hero: categoryHeroHtml(c, records),
      sidebar: side(prCardHtml() + articleLinksHtml(list) + modelGuideHtml()),
      content:
        (lead
          ? `<div class="post cat-lead">${lead}</div>`
          : `<h1>${esc(c.name)}の適合を調べる</h1>` +
            `<p class="lead">${esc(c.name)}について、メーカー公式の一次情報で確認した適合です。</p>`) +
        (adsOn ? prNoticeHtml() : '') +
        `<h2 class="section-title">本体型番から逆引き</h2>` +
        lookupTableHtml(records, { categorySlug: c.slug }) +
        `<h2 class="section-title">${esc(c.name)}の記事（${list.length}本）</h2>` +
        articleCards(list),
      year: '2026',
    }),
  );
}

// ---- トップページ

const pickup = pickupRecords();
const categoryCards = `<div class="cats">${site.categories
  .map((c) => {
    const ui = CAT_UI[c.slug] || { short: c.name, icon: 'box', makers: '' };
    const r = allRecords.filter((row) => row.category === c.slug).length;
    return (
      `<a class="cat" href="/${c.slug}/">` +
      `<span class="ci">${icon(ui.icon, 20, '#2563eb')}</span>` +
      `<span style="min-width:0"><b class="cat-full">${esc(c.name)}</b><b class="cat-short">${esc(ui.short)}</b><small>${esc(ui.makers)}</small><span class="cnt">${r}件</span></span>` +
      `</a>`
    );
  })
  .join('')}</div>`;

writeFile(
  'index.html',
  render(baseTpl, {
    ...common,
    bodyClass: 'page-home',
    title: `${esc(site.name)} — ${esc(site.tagline)}`,
    description: esc(site.description),
    canonical: `${ORIGIN}/`,
    ogType: 'website',
    jsonLd: JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: site.name,
      description: site.description,
      url: `${ORIGIN}/`,
      inLanguage: site.lang,
    }),
    breadcrumb: '',
    hero: homeHeroHtml(
      allRecords.length,
      allRecords.map((r) => r.verifiedOn).reduce((max, d) => (d > max ? d : max), '2026-12-21'),
    ),
    sidebar: side(''),
    content:
      (adsOn ? prNoticeHtml() : '') +
      `<div class="sech"><h2>カテゴリから絞り込む</h2><span>${site.categories.length}カテゴリ・主要メーカー対応</span></div>` +
      categoryCards +
      `<div class="main2" data-dash data-index="/parts-index.json" data-page-size="12" data-pickup-ids="${pickup.map((r) => r.id).join(',')}">` +
      `<div id="lookup-results">` +
      `<div class="sech"><h2>適合パーツ一覧</h2><span>全<span data-dash-total>${allRecords.length}</span>件中 <span data-dash-count>${pickup.length}</span>件を表示</span></div>` +
      `<p class="lookup__empty" data-dash-empty hidden>一致する型番はありません。</p>` +
      `<div class="part-list" data-dash-list>${pickup.map((r) => partCardHtml(r, { compact: true })).join('')}</div>` +
      `<div class="more-wrap"><button type="button" class="more-btn" data-dash-more>もっと見る</button></div>` +
      `</div>` +
      `<div class="side">` +
      prCardHtml() +
      modelGuideHtml() +
      articleLinksHtml(byRecent) +
      `</div></div>`,
    year: '2026',
  }),
);

// ---- サイトマップ（HTML）

const sitemapTrail = [{ path: '/', label: 'ホーム' }, { label: 'サイトマップ' }];

writeFile(
  'sitemap/index.html',
  render(baseTpl, {
    ...common,
    bodyClass: 'page-static',
    title: `サイトマップ | ${esc(site.name)}`,
    description: '「型番パーツ帳」の全ページ一覧です。',
    canonical: `${ORIGIN}/sitemap/`,
    ogType: 'website',
    jsonLd: JSON.stringify(breadcrumbLd(sitemapTrail)),
    breadcrumb: crumbs(sitemapTrail),
    sidebar: side(aboutWidget + categoryWidget),
    content:
      '<div class="sitemap"><h1>サイトマップ</h1>' +
      site.categories
        .map(
          (c) =>
            `<h2 class="section-title">${esc(c.name)}</h2>` +
            `<ul class="link-list"><li><a href="/${c.slug}/">${esc(c.name)}の適合を調べる</a></li></ul>` +
            postListHtml(byRecent.filter((a) => a.category === c.slug), 'link-list'),
        )
        .join('') +
      '<h2 class="section-title">このサイトについて</h2><ul class="link-list">' +
      site.nav.map((n) => `<li><a href="${n.path}">${esc(n.label)}</a></li>`).join('') +
      '</ul></div>',
    year: '2026',
  }),
);

// ---- 404

writeFile(
  '404.html',
  render(baseTpl, {
    ...common,
    bodyClass: 'page-static',
    title: `ページが見つかりません | ${esc(site.name)}`,
    description: 'お探しのページは見つかりませんでした。',
    canonical: `${ORIGIN}/404.html`,
    ogType: 'website',
    jsonLd: JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: 'ページが見つかりません',
      inLanguage: site.lang,
    }),
    breadcrumb: '',
    sidebar: side(''),
    content: '<h1>ページが見つかりません</h1><p><a href="/">トップへ戻る</a></p><p><a href="/sitemap/">サイトマップから探す</a></p>',
    year: '2026',
  }),
);

// ---- sitemap.xml / robots.txt

const urls = [
  { loc: `${ORIGIN}/`, lastmod: latestUpdated },
  ...indexableCategories
    .filter((c) => {
      const state = categoryIndexState(c, articles, allRecords);
      return state.hasVerified && !state.thin;
    })
    .map((c) => ({
      loc: `${ORIGIN}/${c.slug}/`,
      lastmod: [
        ...articles.filter((a) => a.category === c.slug).map((a) => a.updated),
        ...datasets.filter((d) => d.category === c.slug).map((d) => d.updated),
      ].reduce((max, d) => (d > max ? d : max), ''),
    })),
  ...byRecent.map((a) => ({ loc: a.url, lastmod: a.updated })),
  ...pages.map((p) => ({ loc: p.url, lastmod: p.updated })),
  { loc: `${ORIGIN}/sitemap/`, lastmod: latestUpdated },
];

writeFile(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${u.loc}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}</url>`)
    .join('\n')}\n</urlset>\n`,
);

const robotsLines = [
  '# AI学習クローラは既定で拒否。許可するクローラは content/site.json の robots.allowAI。',
  '',
  ...site.robots.allowAI.flatMap((ua) => [`User-agent: ${ua}`, 'Allow: /', '']),
  ...site.robots.denyAI.flatMap((ua) => [`User-agent: ${ua}`, 'Disallow: /', '']),
  'User-agent: *',
  'Allow: /',
  '',
  `Sitemap: ${ORIGIN}/sitemap.xml`,
  '',
];

writeFile('robots.txt', robotsLines.join('\n'));

for (const ds of datasets) {
  writeFile(`data/${ds.category}.json`, JSON.stringify(ds, null, 2) + '\n');
}
writeFile('data/lookup.json', JSON.stringify({ records: allRecords }, null, 2) + '\n');
writeFile(
  'parts-index.json',
  JSON.stringify({
    records: allRecords.map((r) => ({
      id: r.id,
      category: r.category,
      maker: r.maker,
      model: r.model,
      partNumber: r.partNumber,
      consumableName: r.consumableName,
      kind: r.kind,
      fit: r.fit,
      notes: r.notes,
      sourceUrl: r.sourceUrl,
      sourceTitle: r.sourceTitle,
      verifiedOn: r.verifiedOn,
    })),
  }) + '\n',
);

copyDir(path.join(ROOT, 'public'), DIST);

console.log(
  `built: ${articles.length} article(s), ${pages.length} page(s), ${site.categories.length} category page(s), ${allRecords.length} compatibility record(s)`,
);
for (const a of articles) console.log(`  /${a.slug}/  ${a.title}`);
if (!adsOn) console.log('\n注意: アフィリエイトIDが未設定のため、広告リンクと開示文言は出していません。');
