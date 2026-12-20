# 適合データの形式と検証手順

本体型番から消耗品への逆引きは、`site/content/data/<category>.json` が正。
記事本文の表は、このデータと同じ一次情報に揃える。

スキーマの機械可読版は `site/content/data/schema.json`。
検証の実装は `site/lib/schema.mjs`。`npm test --prefix site` と `npm run build --prefix site` が実行する。

## ファイル

| パス | 役割 |
|---|---|
| `site/content/data/schema.json` | JSON Schema |
| `site/content/data/<category>.json` | カテゴリごとのデータセット。初期状態は `records: []` |
| `site/lib/schema.mjs` | 検証と読み込み |
| `site/test/fixtures/` | テスト専用。**公開データに移さない** |
| `site/dist/data/<category>.json` | ビルドが検証済みデータセットをコピーしたもの |
| `site/dist/data/lookup.json` | 全カテゴリの行を平坦化したもの。逆引き表の材料 |

`<category>` は `site/content/site.json` の `categories[].slug` と一致させる。
ファイル名と `category` が違うとビルドが落ちる。

## データセット

```json
{
  "schemaVersion": 1,
  "category": "air-purifier-filter",
  "updated": "2026-12-20",
  "records": []
}
```

| キー | 意味 |
|---|---|
| `schemaVersion` | いまは `1` だけ |
| `category` | カテゴリ slug |
| `updated` | このファイルを最後に見直した日（YYYY-MM-DD） |
| `records` | 適合の行。未確認の行は入れない |

## 1行（record）

```json
{
  "id": "一意なID",
  "appliance": {
    "maker": "本体メーカーの公式表記",
    "model": "本体型番の公式表記",
    "name": "任意。公式の製品名"
  },
  "consumable": {
    "kind": "genuine",
    "maker": "消耗品メーカーの公式表記",
    "partNumber": "部品番号の公式表記",
    "name": "任意。公式の製品名"
  },
  "fit": "compatible",
  "notes": "任意。公式に条件があるときだけ",
  "source": {
    "url": "https://メーカー公式の該当ページ",
    "title": "出典ページの題",
    "verifiedOn": "2026-12-20"
  }
}
```

| キー | 許す値 |
|---|---|
| `consumable.kind` | `genuine`（純正） / `compatible`（互換。公式が互換として示したものだけ） |
| `fit` | `compatible` / `not-compatible` / `conditional` |

`kind: compatible` は、互換メーカーの自称ではなく、**本体メーカーまたは当該消耗品の公式が適合を示している**ときに使う。
示していなければ行を作らない。

## 置いてはいけないもの

次のキーはスキーマに無く、検証が落とす。

- 価格、在庫
- 販売サイトの商品識別子
- アフィリエイトID、トラッキングID

価格や在庫は変動するので、適合データにも記事にも書かない。
販売ページへのリンクが必要になったら、`site/content/site.json` のアフィリエイト設定と
`site/lib/affiliate.mjs` を使い、識別子は販売ページで型番一致を確認してから別台帳に足す。
初期状態ではその台帳自体を置いていない。

## 検証手順

1. メーカー公式の製品ページ、公式互換表、または取扱説明書を開く
2. 本体型番と部品番号が、そのページの表記と一致することを確認する
3. `source.url` にそのページのURL、`source.verifiedOn` に確認日を書く
4. `updated` を更新する
5. `cd site && npm test && npm run build` を実行する
6. カテゴリページの逆引き表に行が出ること、出典リンクが公式URLであることを見る

通販サイト、比較サイト、検索結果の要約は手順1の代わりにしない。
ページが開けない、表記が一致しない、条件が読み取れない場合は行を追加しない。

## 公開との関係

`records` が空で記事も2本未満のカテゴリは、ページは出すが `noindex,follow` にし、
`sitemap.xml` に載せない。検証済みの行が入ると、カテゴリページの逆引き表に出る。
