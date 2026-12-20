# HANDOFF

最終更新: **2026-12-21**（浄水器カートリッジの初回データ94件と記事2本を追加。このファイルだけ読めば再開できる状態を保つ。**継ぎ足さず書き直す。履歴は git log。**）

---

## 1. いま何をしているのか

家電・日用品の本体型番から適合消耗品を逆引きするサイト「**型番パーツ帳**」。
公式一次情報で確認できた対応だけを載せる。最初のカテゴリとして **浄水器カートリッジ** を入れた。

| | |
|---|---|
| 公開URL | **https://parts.nexeed-lab.com/** |
| リポジトリ | `github.com/oshima0627/parts` |
| ソース | `site/`（Workers Builds の Root directory は `/site`） |
| 記事 | **2本**（どちらも `water-purifier-cartridge`） |
| 適合データ | **94件**（浄水器カートリッジのみ。他3カテゴリは `records: []`） |
| 内訳 | 東レ トレビーノ 18 / 三菱ケミカル・クリンスイ 40 / パナソニック 36 |
| 出典 | 公式 HTTP 200 のメーカーURL 38件。確認日 `2026-12-21` |
| 運営者 | 大島 直孝 / info@nexeed-lab.com |
| アフィリエイト | ID未設定。`affiliateEnabled: false`。広告リンクも開示文言も出していない |
| X | 未設定（`xHandle` は空） |

パナソニック公式一覧で赤字の生産終了品カートリッジ（12行）は、`notes` に生産終了品と残し、`fit: "conditional"` にしている。

記事:

- `/water-purifier-cartridge/torayvino-cartridge-lookup/`
- `/water-purifier-cartridge/cleansui-panasonic-cartridge-lookup/`

検証済みデータと記事が揃ったカテゴリは index 対象。空のカテゴリは `noindex,follow` のまま、`sitemap.xml` に載せない。

この変更は作業ブランチの PR にある。`main` へマージされるまで本番には出ない。

## 2. 次にやること

1. **PR をレビューして `main` へマージする**
2. **本番を確認する**
   - https://parts.nexeed-lab.com/water-purifier-cartridge/ に94件の逆引き表が出ること
   - 上記2記事が開けること
   - カテゴリページに `noindex` が無く、`sitemap.xml` にカテゴリと2記事が載ること
3. **そのあと、どちらかを進める**
   - `parts.nexeed-lab.com` 向けのアフィリエイトIDを申請する（発行されるまで `associateTag` / `rakutenAffiliateId` / `moshimoAId` は空、`affiliateEnabled` は false）
   - 次カテゴリ（空気清浄機フィルター、電動歯ブラシ替えブラシ、掃除機紙パック）のメーカー一次情報リサーチに進む
4. Cloudflare Workers Builds の Git 連携が未設定なら、リポジトリ `oshima0627/parts`、Root `/site`、Build `npm run build`、Deploy `npx wrangler deploy` を設定する
5. Cloudflare Web Analytics のトークンが発行されたら `webAnalyticsToken` に入れる

## 3. 判断待ち

| # | 内容 |
|---|---|
| 1 | Amazonアソシエイト開始後に Amazonbot を robots.txt で許可するか |
| 2 | X アカウントを開設するか（開設するまで `xHandle` は空） |
| 3 | 次に調査するメーカーとカテゴリ |
| 4 | アフィリエイトID申請と次カテゴリ展開のどちらを先にするか |

## 4. 踏みやすい罠

- 型番・適合・販売情報・ASIN・アフィリエイトIDを推測で書かない
- テスト用フィクスチャ（`site/test/fixtures/`）を `content/data/` や記事に移さない
- 日本語の太字は、閉じの `**` を約物の直後に置いて後ろに文字を続けない
- `site/public/` を直しても、配信は `node site/build.mjs` の `dist/`
- 空カテゴリを sitemap に載せない。検証済みデータか記事が揃うまで noindex のまま
- パナソニックの生産終了品カートリッジは `notes` の表記を消さず、`fit` は `conditional` のままにする
- ワークツリーを始めたら `cd site && npm install`

```bash
cd site && npm install && npm test && npm run build
```

## 5. 地図

| ファイル | 中身 |
|---|---|
| `docs/data-schema.md` | 適合データの形式と検証手順 |
| `specs/article-contract.md` | 公開の二値基準 |
| `site/README.md` | 実装と Workers Builds の設定 |
| `site/content/data/schema.json` | データセットの JSON Schema |
| `site/content/data/water-purifier-cartridge.json` | 浄水器カートリッジの適合94件 |
