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
import { affiliateReady, resolveAmazonLink, resolveLinks } from './lib/affiliate.mjs';

const ROOT = import.meta.dirname;
const DIST = path.join(ROOT, 'dist');

const site = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/site.json'), 'utf8'));
const baseTpl = fs.readFileSync(path.join(ROOT, 'templates/base.html'), 'utf8');

const ORIGIN = site.origin.replace(/\/$/, '');
const catName = (slug) => site.categories.find((c) => c.slug === slug)?.name;
const categorySlugs = site.categories.map((c) => c.slug);

const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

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

function consumableLabel(r) {
  const name = r.consumableName ? `${esc(r.consumableName)} ` : '';
  return `${name}<span class="compat-part">${esc(r.partNumber)}</span>`;
}

function lookupCardsHtml(records) {
  return `<div class="compat-cards">${records
    .map((r) => {
      const notes = r.notes ? `<p class="compat-card__notes">${esc(r.notes)}</p>` : '';
      const cta = amazonOn
        ? `<p class="compat-card__cta">${resolveAmazonLink(r.partNumber, 'Amazonで見る', site, esc, 'buy buy--block')}</p>`
        : '';
      return (
        `<article class="compat-card" ${lookupAttrs(r)}>` +
        `<header class="compat-card__head">` +
        `<p class="compat-card__maker">${esc(r.maker)}</p>` +
        `<p class="compat-card__fit">${esc(FIT_LABEL[r.fit] || r.fit)}</p>` +
        `</header>` +
        `<p class="compat-card__model"><span class="compat-card__k">本体型番</span> ${esc(r.model)}</p>` +
        `<p class="compat-card__part"><span class="compat-card__k">品番</span> ${consumableLabel(r)}</p>` +
        `<p class="compat-card__kind">${esc(KIND_LABEL[r.kind] || r.kind)} ／ ${esc(r.consumableMaker)}</p>` +
        notes +
        `<p class="compat-card__source"><a href="${esc(r.sourceUrl)}" rel="noopener" target="_blank">${esc(r.sourceTitle)}</a>` +
        ` <time datetime="${esc(r.verifiedOn)}">確認日 ${esc(r.verifiedOn)}</time></p>` +
        cta +
        `</article>`
      );
    })
    .join('')}</div>`;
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
        `<td>${consumableLabel(r)}<span class="compat-table__meta">${esc(KIND_LABEL[r.kind] || r.kind)} ／ ${esc(r.consumableMaker)}</span></td>` +
        `<td>${esc(FIT_LABEL[r.fit] || r.fit)}</td>` +
        `<td class="compat-table__notes">${r.notes ? esc(r.notes) : '—'}</td>` +
        `<td><a href="${esc(r.sourceUrl)}" rel="noopener" target="_blank">${esc(r.sourceTitle)}</a>` +
        `<span class="compat-table__date">${esc(r.verifiedOn)}</span></td>` +
        (amazonOn
          ? `<td class="compat-table__cta">${resolveAmazonLink(r.partNumber, 'Amazonで見る', site, esc, 'buy buy--table')}</td>`
          : '') +
        `</tr>`,
    )
    .join('');
  return (
    `<div class="lookup" data-lookup>` +
    `<label class="lookup__label" for="lookup-${esc(categorySlug || 'all')}">本体型番で絞り込む</label>` +
    `<input class="lookup__input" id="lookup-${esc(categorySlug || 'all')}" data-lookup-input type="search" inputmode="text" autocomplete="off" placeholder="本体型番・メーカー・部品番号">` +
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
        resolveAmazonLink(part, 'Amazonで見る', site, esc, 'buy buy--block') +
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

function categoryIndexState(category, articles, records) {
  const articleCount = articles.filter((a) => a.category === category.slug).length;
  const recordCount = records.filter((r) => r.category === category.slug).length;
  const hasVerified = articleCount > 0 || recordCount > 0;
  const thin = recordCount === 0 && articleCount < 2;
  return { articleCount, recordCount, hasVerified, thin };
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
].reduce((max, d) => (d > max ? d : max), '2026-12-20');

const indexableCategories = site.categories.filter((c) => {
  const state = categoryIndexState(c, articles, allRecords);
  return state.hasVerified && !state.thin;
});
// ナビはカテゴリが2つ以上あれば出す。index 可否とは別（空カテゴリでも人が辿れるようにする）。
const showCategoryNav = site.categories.length >= 2;

const catNavItems = site.categories.map((c) => ({ path: `/${c.slug}/`, label: c.name }));
const headerNavItems = showCategoryNav ? catNavItems : [];

const linkList = (items) => items.map((n) => `<a href="${n.path}">${esc(n.label)}</a>`).join('');
const navHtml = linkList(headerNavItems);
const fnavHtml = linkList([...catNavItems, ...site.nav]);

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

const categoryCards = `<nav class="cat-cards" aria-label="カテゴリー">${site.categories
  .map((c) => {
    const n = articles.filter((a) => a.category === c.slug).length;
    const r = allRecords.filter((row) => row.category === c.slug).length;
    return (
      `<a class="cat-card" href="/${c.slug}/">` +
      `<span class="cat-card__name">${esc(c.name)}</span>` +
      `<span class="cat-card__count">${n}記事 / 適合${r}件</span>` +
      `</a>`
    );
  })
  .join('')}</nav>`;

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
      year: String(new Date(a.updated).getFullYear()),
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
      year: String(new Date(p.updated).getFullYear()),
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
      sidebar: side(aboutWidget + widget('新着記事', postListHtml(byRecent.slice(0, 5))) + categoryWidget),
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
      year: String(new Date().getFullYear()),
    }),
  );
}

// ---- トップページ

writeFile(
  'index.html',
  render(baseTpl, {
    ...common,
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
    sidebar: side(''),
    content:
      `<h1>${esc(site.tagline)}</h1><p class="lead">${esc(site.description)}</p>` +
      (adsOn ? prNoticeHtml() : '') +
      `<h2 class="section-title">本体型番から探す</h2>` +
      `<p class="lead lead--tight">カテゴリを選ぶと、公式一次情報で確認した適合表を型番で絞り込めます。</p>` +
      lookupTableHtml(allRecords, { categorySlug: 'all' }) +
      `<h2 class="section-title">カテゴリ</h2>` +
      categoryCards +
      `<h2 class="section-title">新着記事</h2>` +
      articleCards(byRecent),
    year: String(new Date().getFullYear()),
  }),
);

// ---- サイトマップ（HTML）

const sitemapTrail = [{ path: '/', label: 'ホーム' }, { label: 'サイトマップ' }];

writeFile(
  'sitemap/index.html',
  render(baseTpl, {
    ...common,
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
    year: String(new Date().getFullYear()),
  }),
);

// ---- 404

writeFile(
  '404.html',
  render(baseTpl, {
    ...common,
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
    year: String(new Date().getFullYear()),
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

copyDir(path.join(ROOT, 'public'), DIST);

console.log(
  `built: ${articles.length} article(s), ${pages.length} page(s), ${site.categories.length} category page(s), ${allRecords.length} compatibility record(s)`,
);
for (const a of articles) console.log(`  /${a.slug}/  ${a.title}`);
if (!adsOn) console.log('\n注意: アフィリエイトIDが未設定のため、広告リンクと開示文言は出していません。');
