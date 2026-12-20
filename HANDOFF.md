# HANDOFF

最終更新: **2026-12-20**（初期スキャフォールド。検証済みの適合データ0件、記事0本。このファイルだけ読めば再開できる状態を保つ。**継ぎ足さず書き直す。履歴は git log。**）

---

## 1. いま何をしているのか

家電・日用品の本体型番から適合消耗品を逆引きするサイト「**型番パーツ帳**」の初期構築。
公式一次情報で確認できた対応だけを載せる。初期公開時点では適合データも記事も空。

| | |
|---|---|
| 公開URL | **https://parts.nexeed-lab.com/** |
| リポジトリ | `github.com/oshima0627/parts` |
| ソース | `site/`（Workers Builds の Root directory は `/site`） |
| 記事 | **0本** |
| 適合データ | **0件**（4カテゴリとも `records: []`） |
| 運営者 | 大島 直孝 / info@nexeed-lab.com |
| アフィリエイト | ID未設定。`affiliateEnabled: false`。広告リンクも開示文言も出していない |
| X | 未設定（`xHandle` は空） |

カテゴリページは生成しているが、検証済みコンテンツが無いので `noindex,follow`。`sitemap.xml` にも載せていない。

## 2. 次にやること

1. **Cloudflare Workers Builds の Git 連携**
   - リポジトリ `oshima0627/parts`
   - Root directory: `/site`
   - Build: `npm run build`
   - Deploy: `npx wrangler deploy`
   - カスタムドメイン `parts.nexeed-lab.com`（`wrangler.jsonc` に `custom_domain: true` 済み）
2. **アフィリエイトIDの設定**（公式に発行されてから）
   - `site/content/site.json` の `associateTag` / `rakutenAffiliateId` / `moshimoAId`
   - 値が入るまで推測で埋めない。`affiliateEnabled` は ID 設定後に true
3. **最初のメーカー一次情報リサーチ**
   - 1カテゴリから始める（例: 空気清浄機フィルター）
   - 公式互換表・製品ページ・取扱説明書だけを根拠にする
   - 確認できた行だけ `site/content/data/<category>.json` に足し、`npm test` を通す
   - 記事を書く場合は `specs/article-contract.md` を満たす
4. Cloudflare Web Analytics のトークンが発行されたら `webAnalyticsToken` に入れる

## 3. 判断待ち

| # | 内容 |
|---|---|
| 1 | Amazonアソシエイト開始後に Amazonbot を robots.txt で許可するか |
| 2 | X アカウントを開設するか（開設するまで `xHandle` は空） |
| 3 | 最初に調査するメーカーとカテゴリ |

## 4. 踏みやすい罠

- 型番・適合・価格・在庫・ASIN・アフィリエイトIDを推測で書かない
- テスト用フィクスチャ（`site/test/fixtures/`）を `content/data/` や記事に移さない
- 日本語の太字は、閉じの `**` を約物の直後に置いて後ろに文字を続けない
- `site/public/` を直しても、配信は `node site/build.mjs` の `dist/`
- 空カテゴリを sitemap に載せない。検証済みデータか記事が揃うまで noindex のまま
- ワークツリーを始めたら `cd site && npm install`

```bash
cd site && npm install && npm run build && npm test
```

## 5. 地図

| ファイル | 中身 |
|---|---|
| `docs/data-schema.md` | 適合データの形式と検証手順 |
| `specs/article-contract.md` | 公開の二値基準 |
| `site/README.md` | 実装と Workers Builds の設定 |
| `site/content/data/schema.json` | データセットの JSON Schema |
