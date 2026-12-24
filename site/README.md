# site — 「型番パーツ帳」（Cloudflare Workers Static Assets）

`content/articles/*.md` と `content/data/*.json` を HTML に変換して `dist/` に出し、
Cloudflare Workers の Static Assets として配信する。Worker（`src/index.js`）は
ASSETS へ渡すだけで、CSS・画像・JSON はアセット配信のまま返す。

## デプロイは Git 連携で自動にする

**`main` に push すると Cloudflare Workers Builds がビルドしてデプロイする**想定。
初期スキャフォールド時点では、この Git 連携はまだ設定していない。

| 設定 | 値 |
|---|---|
| リポジトリ | `oshima0627/parts` |
| 本番ブランチ | `main` |
| **Root directory（Path）** | **`/site`** ← これを指定しないと `package.json` を見つけられない |
| ビルドコマンド | `npm run build`（依存のインストールは Workers Builds が自動でやる） |
| デプロイコマンド | `npx wrangler deploy` |
| 非本番ブランチ | `npx wrangler versions upload`（プレビュー版を作るだけで本番には出ない） |
| Preview builds | 有効にする |

カスタムドメインは `wrangler.jsonc` の `parts.nexeed-lab.com`（`custom_domain: true`）。

## コマンド（ローカル開発）

```bash
npm install                # 初回のみ
npm run build              # content/ → dist/
npm test                   # スキーマ・アフィリエイト・ビルド成果物の検査
npm run dev                # build してから wrangler dev（http://localhost:8787）
npm run deploy             # 手動デプロイ。通常は Git 連携に任せる
npm run clean              # dist/ を消す
```

## デザイン

Plan A（モダン精密ツール・即逆引きダッシュボード型）。

| 要素 | 値 |
|---|---|
| 背景 / 本文色 | `#f8fafc` / `#0f172a` |
| アクセント | 精密ブルー `#2563eb`、確認ミント `#059669`、購買アンバー `#f59e0b` |
| ヘッダー | 白バー、グラデーションのロゴマーク、カテゴリリンク（5〜8件でも折り返し可）、`型番の確認方法` |
| トップ | 検索バーとクイック型番、カテゴリカード、代表ピックアップ＋全678件のライブ検索 |
| 適合表示 | 900px未満はカード、900px以上のカテゴリは折り返し表。Amazonボタンはモバイルで高さ44px以上 |
| フッタ | 中央揃えの `© 2026 型番パーツ帳` |

ライト固定（`color-scheme: light`）。

モバイルのヘッダーナビは折りたたみメニューにする。

## ページの種類

| 種類 | 出力 |
|---|---|
| トップ | 検索ダッシュボード、カテゴリ、代表適合、記事リンク。全件は `/parts-index.json` で絞り込む |
| カテゴリ | `/<category>/`。逆引き表＋記事一覧 |
| 記事 | `/<category>/<slug>/`。目次、パンくず、JSON-LD、一次情報ブロック、関連リンク |
| 固定ページ | `/about/` `/privacy/` |
| 自動生成 | `/sitemap/` `/sitemap.xml` `/robots.txt` `/404.html` |

### 空カテゴリ・薄いカテゴリ

検証済みの適合データが無く、記事も2本未満のカテゴリは次のように扱う。

| 対象 | 扱い |
|---|---|
| `/<category>/` | **`noindex,follow`** |
| `sitemap.xml` | **載せない** |
| HTML のサイトマップとカテゴリカード | 人が辿れるように残す |

検証済みデータが入るか、記事が2本以上になったら、該当カテゴリを index 対象に戻す。

## 適合データ

正は `content/data/<category>.json`。形式は `docs/data-schema.md` と `content/data/schema.json`。
ビルド時に `lib/schema.mjs` が検証し、落ちたら HTML を出さない。

初期状態の `records` は空配列。テスト用の行は `test/fixtures/` にだけ置く。

カテゴリページの逆引きは、`public/lookup.js` が本体型番・メーカー・部品番号で絞り込む。トップは `/parts-index.json` の全678件を同じスクリプトが検索する。
記事の「部品番号でAmazonを探す」も、同じスクリプトが本体型番・部品番号で絞り込む。
入力はブラウザ内だけで処理する。

## 記事の追加

`content/articles/<name>.md` を作る。front matter は次が必須。

```markdown
---
title: 記事タイトル
description: 検索結果に出る説明文
slug: air-purifier-filter/example-slug
category: air-purifier-filter
published: 2026-12-20
updated: 2026-12-20
verified: 2026-12-20
---

本文（GFM。表が使える）

出典はメーカー公式の https URL を本文に書く。
```

ビルドは次を落とす。

- 必須 front matter の欠落、未定義カテゴリ
- `verified` が無い、本文に公式 https URL が無い
- 通販サイトURLを一次情報にしている
- 日本語の太字が約物で壊れる形
- 引用の直後に空行がなく本文が飲み込まれる

広告リンクを置きたい位置には `[[LINK:商品名]]` と書く。ID未設定のあいだはプレースホルダになる。
`affiliateEnabled` かつ `associateTag` があるときは、逆引き表の各行と、記事に出た部品番号の検索リンクも自動で出す。検索語は公式データまたは記事本文の部品番号だけを使い、ASIN は推測しない。

## アフィリエイト

`content/site.json` の設定。

| キー | 現在値 |
|---|---|
| `affiliateEnabled` | `true` |
| `associateTag` | `nexeedparts-22` |
| `rakutenAffiliateId` | 空 |
| `moshimoAId` | 空 |

組み立ては `lib/affiliate.mjs`。IDが空、または `affiliateEnabled` が false のときはリンクを出さない。
Amazon リンクは `https://www.amazon.co.jp/s?k=<部品番号>&tag=nexeedparts-22` の検索URLにする。
楽天・もしもは ID が空のあいだボタンもURLも出さない。
もしもの実URLは管理画面の発行物を転記する。推測で組み立てない。

## 生成物の確認

`npm run build` のあと、少なくとも次があること。

- `dist/index.html`
- `dist/about/index.html`
- `dist/privacy/index.html`
- `dist/sitemap/index.html`
- `dist/sitemap.xml`
- `dist/robots.txt`
- `dist/404.html`
- `dist/styles.css`
