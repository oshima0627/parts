# HANDOFF

最終更新: **2026-12-23**（Plan A の即逆引きダッシュボードへ全面刷新した。このファイルだけ読めば再開できる状態を保つ。**継ぎ足さず書き直す。履歴は git log。**）

---

## 1. いま何をしているのか

家電・日用品の本体型番から適合消耗品を逆引きするサイト「**型番パーツ帳**」。
公式一次情報で確認できた対応だけを載せる。検証済みカテゴリは **浄水器カートリッジ**、**空気清浄機フィルター**、**掃除機紙パック**、**電動歯ブラシ替えブラシ**。4カテゴリともデータと記事が揃い、index 対象。

見た目はオーナー承認の **Plan A（モダン精密ツール・即逆引きダッシュボード型）**。作業ブランチ `cursor/plan-a-dashboard-d2eb` の PR にある。`main` へマージされるまで本番には出ない。

| | |
|---|---|
| 公開URL | **https://parts.nexeed-lab.com/** |
| リポジトリ | `github.com/oshima0627/parts` |
| ソース | `site/`（Workers Builds の Root directory は `/site`） |
| 記事 | **8本**（各カテゴリ2本） |
| 適合データ | **349件**（浄水器 94 / 空気清浄機 81 / 掃除機紙パック 89 / 電動歯ブラシ替えブラシ 85） |
| 浄水器の内訳 | 東レ トレビーノ 18 / 三菱ケミカル・クリンスイ 40 / パナソニック 36 |
| 空気清浄機の内訳 | シャープ 33 / パナソニック 29 / ダイキン 19 |
| 掃除機紙パックの内訳 | パナソニック 37 / 日立 36 / 三菱電機 16 |
| 電動歯ブラシ替えブラシの内訳 | パナソニック 85（本体15型番、公式消耗品ページ15件） |
| 出典 | 浄水器は公式メーカーURL 38件。空気清浄機は公式 HTTP 200 のメーカーURL 14件。掃除機紙パックは公式 HTTP 200 のメーカーURL 24件。電動歯ブラシ替えブラシは公式 HTTP 200 のメーカーURL 15件。確認日はいずれも `2026-12-21` |
| 運営者 | 大島 直孝 / info@nexeed-lab.com |
| アフィリエイト | `https://parts.nexeed-lab.com` は Amazonアソシエイト（Store ID `sunpou-22`）に登録済み。`site/content/site.json` の `associateTag` は `nexeedparts-22`、`affiliateEnabled: true`。Amazon リンクは部品番号の検索URL（`tag=nexeedparts-22`）で、ASIN 直リンクは置いていない。楽天・もしものIDは空のまま |
| X | 未設定（`xHandle` は空） |

パナソニック公式一覧で赤字の生産終了品カートリッジ（12行）は、`notes` に生産終了品と残し、`fit: "conditional"` にしている。

空気清浄機フィルターで公式メモに残している注意:

- パナソニック F-VXS55 は、公式PDFの適用機種欄に同型番を含む行が2つあり、集じんフィルター F-ZXVP55 と F-ZXJP50 の両方を行にしている
- ダイキンの脱臭フィルターは公式一覧で任意交換。注記は「脱臭フィルターは交換不要ですが、必要に応じてご購入いただけます。」
- シャープ KI-TD50 と FU-U40 は集じん・脱臭一体型フィルター。KC-500Y9 はフィルターワク 2801380018 とフィルターオサエ 2802140115 も公式ページに掲載

掃除機紙パックで公式メモに残している注意:

- パナソニックの消耗品ページ注記は「品番末尾に「-K」や「-W」がある場合は、色柄コードです。」
- パナソニック MC-NX600KM は本体仕様ページの付属品「紙パックAMC-NU1（1枚）」が出典。AMC-NU1 の消耗品ページには対応本体一覧が無い
- 日立 CVシリーズは取扱説明書に GP-2000FS / GP-130FS / GP-110F / GP-75F が並記。お買い上げ時のパックは本体ごとに異なる
- 日立 PKVシリーズは GP-S120FS または GP-S120FSA。取扱説明書に「パックフィルターは純正品(PKV-型用)をご使用ください」
- 三菱電機 Be-K は仕様ページ付属品が MP-9、別売部品の補充用紙パックが MP-9A / MP-7A / MP-3A / MP-2
- 三菱電機 HC-JK2E は仕様ページ付属品が MP-STC1。確認メモに MP-STC1-5P（5枚入り）の案内がある

電動歯ブラシ替えブラシで公式メモに残している注意:

- パナソニックの消耗品ページ注記は「品番末尾に「-K」や「-W」がある場合は、色柄コードです。」
- EW0830 の行は EW-DT88 / EW-DP58 / EW-DP38 だけ
- EW0941 の行は EW-DK31 / EW-DT72 / EW-DL58 だけ
- EW0967 の行は EW-DS29 だけ
- ブラウン オーラルB とフィリップス ソニッケアーは、本体型番と部品番号を1対1で示す公式一次情報の表だけを載せる方針のため未掲載

記事:

- `/water-purifier-cartridge/torayvino-cartridge-lookup/`
- `/water-purifier-cartridge/cleansui-panasonic-cartridge-lookup/`
- `/air-purifier-filter/sharp-filter-lookup/`
- `/air-purifier-filter/panasonic-daikin-filter-lookup/`
- `/vacuum-bag/panasonic-vacuum-bag-lookup/`
- `/vacuum-bag/hitachi-mitsubishi-vacuum-bag-lookup/`
- `/toothbrush-head/doltz-brush-head-lookup/`
- `/toothbrush-head/pocket-slim-doltz-brush-lookup/`

検証済みデータと記事が揃ったカテゴリは index 対象。4カテゴリとも `noindex` を外し、`sitemap.xml` に載せる。

画面:

- 全ページ共通の Plan A ヘッダー（ロゴ、カテゴリ4リンク、`型番の確認方法` → `/#model-guide`）。390px は折りたたみメニュー
- トップは検索バー、クイック型番（`KI-TX100` / `MCK907A` / `MK206SMX` / `EW-DT88` / `MC-PJ25A`）、カテゴリカード（件数はデータから算出）、代表12件。全349件は `/parts-index.json` を `lookup.js` が検索する
- カテゴリはヒーロー検索、メーカーチップ、900px未満カード / 900px以上折り返し表
- 記事は `#amazon-parts` と部品番号カード
- フッタのコピーライトは中央揃えの `© 2026 型番パーツ帳` のみ。開示文言は残す
- 契約A3の禁止語（価格・在庫・送料・セール・割引・安い・¥・円 など）は公開UI・記事・カテゴリ文から外した。PRカードの訴求は `品番指定で買い間違い防止`

Amazon 広告リンクの出し方:

- 逆引きは 900px 未満でカード、900px 以上で折り返し表。各件に部品番号の Amazon 検索リンクを出す。モバイルの「Amazonで見る」は高さ 44px 以上
- 記事ページには、本文に出た同じカテゴリの部品番号の検索リンクを出す。`#amazon-parts` へ先頭付近から飛べる。本体型番・部品番号で絞り込める
- 開示文言は全ページのフッター。PR表記は広告リンクがあるトップ・カテゴリ・記事に出す
- `/about/` と `/privacy/` は Amazonアソシエイト参加中であることと、楽天・もしもが未設定であることを書く

Playwright 実測（`site/dist`、検証済み）:

| 画面 | 幅 | scrollWidth / innerWidth | ページ高 | Amazonボタン最小高 |
|---|---|---|---|---|
| `/` | 1280 | 1280 / 1280 | 2019px | 44px |
| `/` | 390 | 390 / 390 | 4070px | 44px |
| `/water-purifier-cartridge/` | 1280 | 1280 / 1280 | 14912px | 44px |
| `/water-purifier-cartridge/` | 390 | 390 / 390 | 24551px | 44px |
| トレビーノ記事 | 1280 | 1280 / 1280 | 5900px | 44px |
| トレビーノ記事 | 390 | 390 / 390 | 10850px | 44px |
| `/about/` | 1280 | 1280 / 1280 | 2123px | — |
| `/about/` | 390 | 390 / 390 | 3902px | — |

トップのクイックチップ `KI-TX100` は全349件から3件（FZ-E100DF / FZ-E100HF / FZ-L75MF）、`MK206SMX` は1件（MKC.SMX）を出した。横溢れは上記すべてで無し。

## 2. 次にやること

1. **PR をレビューして `main` へマージする**
2. **本番を確認する**
   - https://parts.nexeed-lab.com/ で、検索バーとクイック型番から全349件を絞り込めること。初期表示が代表件数だけで、旧来の約49,000px一覧になっていないこと
   - 390px ではカードと全幅の「Amazonで見る」（高さ44px以上）、1280px ではカテゴリ表の右端が切れず Amazon 列が見えること
   - 逆引き表と記事に `tag=nexeedparts-22` の Amazon 検索リンクが出ること
   - 記事ページに PR 表記、`#amazon-parts` への案内、部品番号の Amazon 検索カード、本体型番・部品番号の絞り込みが出ること
   - 全ページのフッターが中央揃えの `© 2026 型番パーツ帳` で、開示文言「Amazonのアソシエイトとして、型番パーツ帳は適格販売により収入を得ています。」が出ること
   - 楽天・もしもの空リンクが出ていないこと
   - 浄水器カートリッジ（94件と記事2本）、空気清浄機フィルター（81件と記事2本）、掃除機紙パック（89件と記事2本）、電動歯ブラシ替えブラシ（85件と記事2本）が引き続き開けること
3. **そのあと、どちらかを進める**
   - 楽天アフィリエイト / もしもアフィリエイトのIDを申請する（発行されるまで `rakutenAffiliateId` / `moshimoAId` は空）
   - 電動歯ブラシ替えブラシで未掲載のメーカー（ブラウン オーラルB、フィリップス ソニッケアー）について、本体型番と部品番号を1対1で示す公式一次情報があるかを調べる
4. Cloudflare Workers Builds の Git 連携が未設定なら、リポジトリ `oshima0627/parts`、Root `/site`、Build `npm run build`、Deploy `npx wrangler deploy` を設定する
5. Cloudflare Web Analytics のトークンが発行されたら `webAnalyticsToken` に入れる

## 3. 判断待ち

| # | 内容 |
|---|---|
| 1 | Amazonアソシエイト開始後に Amazonbot を robots.txt で許可するか |
| 2 | X アカウントを開設するか（開設するまで `xHandle` は空） |
| 3 | 次に調査するメーカーとカテゴリ |
| 4 | 楽天・もしものID申請と、未掲載メーカーの一次情報調査のどちらを先にするか |

## 4. 踏みやすい罠

- 型番・適合・販売情報・ASIN・アフィリエイトIDを推測で書かない
- Amazon リンクは部品番号の検索URLだけにする。未確認の ASIN 直リンクは置かない
- 楽天・もしものIDが空のあいだ、それらのボタンやURLを出さない
- 契約A3の禁止語を公開UI・記事・カテゴリ文に戻さない。モックの「最大10%OFF」「送料無料」は使わない
- テスト用フィクスチャ（`site/test/fixtures/`）を `content/data/` や記事に移さない
- 日本語の太字は、閉じの `**` を約物の直後に置いて後ろに文字を続けない
- `site/public/` を直しても、配信は `node site/build.mjs` の `dist/`
- 空カテゴリを sitemap に載せない。検証済みデータか記事が揃うまで noindex のまま
- パナソニックの生産終了品カートリッジは `notes` の表記を消さず、`fit` は `conditional` のままにする
- パナソニック F-VXS55 の集じんフィルター2品番と、ダイキン脱臭フィルターの任意交換注記は `notes` から消さない
- 掃除機紙パックの色柄コード注記、MC-NX600KM の AMC-NU1、日立の並記パック、三菱電機の付属品と補充用紙パックの区別は `notes` から消さない
- 電動歯ブラシ替えブラシの色柄コード注記、EW0830 / EW0941 / EW0967 の対象本体の限定は `notes` と記事から消さない
- 逆引きのカードと表は同じ `data-lookup-id` を持つ。件数表示は ID の重複を除いて数える
- トップの初期HTMLに全349件を戻さない。全件検索は `/parts-index.json`
- フッタのコピーライトに運営者名や Nexeed Lab を足さない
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
| `site/content/data/vacuum-bag.json` | 掃除機紙パックの適合89件 |
| `site/content/data/toothbrush-head.json` | 電動歯ブラシ替えブラシの適合85件 |
| `site/lib/affiliate.mjs` | Amazon 検索URLと広告リンクの組み立て |
| `site/public/lookup.js` | カテゴリ逆引き、トップの全件検索、記事の部品番号カードの絞り込み |
| `site/dist/parts-index.json` | トップのライブ検索用・全349件の索引（ビルド生成） |
