# HANDOFF

最終更新: **2026-12-21**（空気清浄機フィルターの初回データ81件と記事2本を追加。このファイルだけ読めば再開できる状態を保つ。**継ぎ足さず書き直す。履歴は git log。**）

---

## 1. いま何をしているのか

家電・日用品の本体型番から適合消耗品を逆引きするサイト「**型番パーツ帳**」。
公式一次情報で確認できた対応だけを載せる。検証済みカテゴリは **浄水器カートリッジ** と **空気清浄機フィルター**。

| | |
|---|---|
| 公開URL | **https://parts.nexeed-lab.com/** |
| リポジトリ | `github.com/oshima0627/parts` |
| ソース | `site/`（Workers Builds の Root directory は `/site`） |
| 記事 | **4本**（`water-purifier-cartridge` 2本、`air-purifier-filter` 2本） |
| 適合データ | **175件**（浄水器 94 / 空気清浄機 81。他2カテゴリは `records: []`） |
| 浄水器の内訳 | 東レ トレビーノ 18 / 三菱ケミカル・クリンスイ 40 / パナソニック 36 |
| 空気清浄機の内訳 | シャープ 33 / パナソニック 29 / ダイキン 19 |
| 出典 | 浄水器は公式メーカーURL 38件。空気清浄機は公式 HTTP 200 のメーカーURL 14件。確認日はいずれも `2026-12-21` |
| 運営者 | 大島 直孝 / info@nexeed-lab.com |
| アフィリエイト | ID未設定。`affiliateEnabled: false`。広告リンクも開示文言も出していない |
| X | 未設定（`xHandle` は空） |

パナソニック公式一覧で赤字の生産終了品カートリッジ（12行）は、`notes` に生産終了品と残し、`fit: "conditional"` にしている。

空気清浄機フィルターで公式メモに残している注意:

- パナソニック F-VXS55 は、公式PDFの適用機種欄に同型番を含む行が2つあり、集じんフィルター F-ZXVP55 と F-ZXJP50 の両方を行にしている
- ダイキンの脱臭フィルターは公式一覧で任意交換。注記は「脱臭フィルターは交換不要ですが、必要に応じてご購入いただけます。」
- シャープ KI-TD50 と FU-U40 は集じん・脱臭一体型フィルター。KC-500Y9 はフィルターワク 2801380018 とフィルターオサエ 2802140115 も公式ページに掲載

記事:

- `/water-purifier-cartridge/torayvino-cartridge-lookup/`
- `/water-purifier-cartridge/cleansui-panasonic-cartridge-lookup/`
- `/air-purifier-filter/sharp-filter-lookup/`
- `/air-purifier-filter/panasonic-daikin-filter-lookup/`

検証済みデータと記事が揃ったカテゴリは index 対象。空のカテゴリは `noindex,follow` のまま、`sitemap.xml` に載せない。

この変更は作業ブランチの PR にある。`main` へマージされるまで本番には出ない。

## 2. 次にやること

1. **PR をレビューして `main` へマージする**
2. **本番を確認する**
   - https://parts.nexeed-lab.com/air-purifier-filter/ に81件の逆引き表が出ること
   - 上記の空気清浄機フィルター記事2本が開けること
   - カテゴリページに `noindex` が無く、`sitemap.xml` にカテゴリと2記事が載ること
   - 浄水器カートリッジ側（94件と記事2本）も引き続き開けること
3. **そのあと、どちらかを進める**
   - `parts.nexeed-lab.com` 向けのアフィリエイトIDを申請する（発行されるまで `associateTag` / `rakutenAffiliateId` / `moshimoAId` は空、`affiliateEnabled` は false）
   - 次カテゴリ（電動歯ブラシ替えブラシ、掃除機紙パック）のメーカー一次情報リサーチに進む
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
- パナソニック F-VXS55 の集じんフィルター2品番と、ダイキン脱臭フィルターの任意交換注記は `notes` から消さない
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
| `site/content/data/air-purifier-filter.json` | 空気清浄機フィルターの適合81件 |
