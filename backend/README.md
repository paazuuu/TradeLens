# TradeLens API

FastAPI のバックエンド。計算・保存・データ取り込みを受け持ちます。起動方法は[ルートの README](../README.md)、
環境変数は [DEPLOYMENT.md](../DEPLOYMENT.md) にあります。起動後の API 一覧は http://localhost:8000/docs です。

## 決めごと

- 金額とスコアは決まった式で計算し、AI には任せない。
- 値がないものは「ない」と返す（0 や推定値で埋めない）。
- 取得した値・架空の値・AI の出力を区別できるようにする（`source`・`isDemo`・`synthetic`）。
- 公式 API や許可されたデータだけを取り込む。スクレイピングはしない。

## API

| 使える人 | パス |
|---|---|
| 誰でも | `/opportunities` `/products/{id}`（`/price-history` `/forecast` `/oem-analysis` `/similar` `/reviews`） `/markets` `/markets/keywords` `/seasonal` `/dashboard` `/analytics` `/analytics/brands` `/research` `/categories/decompose` `/discovery` `/matching` `/auth/*` `/health` |
| ログイン中 | `/watchlists` `/alerts` `/settings` `/trades` |
| 運用者（`OPS_TOKEN`） | `/ingest/*` `/exchange-rates` `/exchange-rates/refresh` `/monitoring/run` |

`OWNER_EMAIL` を設定すると、`/auth/*` と `/health` 以外の「誰でも」の API にも所有者のログインが必要になります。

「誰でも」の API も、ログイン中ならその人の計算条件で計算します。AI を使うのはログイン中だけです。

## 計算

| ファイル | 内容 |
|---|---|
| `economics.py` | 推定利益・利益率・ROI・損益分岐価格 |
| `buy_check.py` | 仕入れて失敗する理由（赤字・規制・別商品・余裕の薄さ・需要不明・古い価格）と、仕入価格の上限 |
| `fx_risk.py` | 為替が動いたときの利益と、損益が逆転するレート |
| `opportunity_engine.py` | 日本→中国と中国→日本を別々に採点し、高い方を選ぶ |
| `seasonality.py` | 需要のピーク月、仕入れ時期 |
| `forecast.py` | 月次履歴の直線傾向と季節変動を先へ延ばす。履歴が足りなければ返さない |
| `matching_engine.py` `similar.py` | 名称・型番・ブランドによる商品の照合、類似商品 |
| `oem.py` `brands.py` `keywords.py` | OEM の可能性、ブランド別集計、語ごとの市場差 |
| `research.py` | 上の計算を組み合わせ、画面が使う形にまとめる |
| `monitoring.py` | ウォッチリストを評価し、アラートを作る |

## データの取り込み

中国側の価格は人民元のまま保存し、表示や計算のときに今の為替で円に直します。価格の履歴も人民元で残すため、
為替の動きが値上げ・値下げに見えることはありません。中国市場の価格の見通しは人民元で出します。

### 為替

`EXCHANGE_RATE_SOURCE=ecb`（既定）なら、起動時と 6 時間ごとに欧州中央銀行（ECB）の参考レートを
[Frankfurter](https://frankfurter.dev) から取得します。平日に 1 日 1 回公表される基準値で、実際の両替レートではありません。
最後に登録したレートが使われるため、手動の値を使い続けるなら `EXCHANGE_RATE_SOURCE=off` にします。

```bash
AUTH="Authorization: Bearer $OPS_TOKEN"; JSON="Content-Type: application/json"
curl -X POST localhost:8000/exchange-rates/refresh -H "$AUTH"                            # 今すぐ取得
curl -X POST localhost:8000/exchange-rates -H "$AUTH" -H "$JSON" -d '{"rate": 21.3}'     # 手動で登録
```

### 商品（CSV）

画面の「データ取り込み」と同じ処理です。UTF-8 で、1 行に 1 商品。誤りが 1 つでもあれば何も取り込まず、行と列を返します。
必須の列は `name` `brand` `category` `japan_price`（円） `china_price`（元）です。

```bash
curl -X POST "localhost:8000/ingest/csv?dry_run=true" -H "$AUTH" -H "Content-Type: text/csv" --data-binary @products.csv
curl -X POST "localhost:8000/ingest/csv?remove_demo=true" -H "$AUTH" -H "Content-Type: text/csv" --data-binary @products.csv
```

`remove_demo=true` は、取り込みに成功した後で架空のデモ商品を削除します。

### 商品（外部 API）

```bash
curl -X POST localhost:8000/ingest/fetch -H "$AUTH" -H "$JSON" -d '{"sourceName": "http", "query": "キャンプ用品"}'
```

`http` は JSON を返す API 用のひな形です。`DATA_SOURCE_URL`・`DATA_SOURCE_API_KEY`・`DATA_SOURCE_NAME` を設定し、
相手の形式に合わせて `app/datasources/http_source.py` の変換を直します。実在のデータ源とはまだつないでいません。

### 自動取得の候補（2026-12-25 調べ）

つなぐ前に、取得した価格を保存して商売に使ってよいかを、必ず最新の規約で確かめてください。

| 候補 | 状況 |
|---|---|
| Yahoo!ショッピング API | 使わない。[非商用のみ](https://support.yahoo-net.jp/PccDeveloper/s/article/H000011080)で、商用は法人が個別に相談する決まり |
| 楽天市場 商品検索 API | 許可が出るまで使わない。[規約](https://webservice.rakuten.co.jp/guide/rule)第 10 条が、アフィリエイト以外で収益を得る利用、定められた目的以外での情報の利用、不特定多数に共有される場所への保存を禁じている（検索で得た英語参考訳の要約による。原文は未確認） |
| Amazon SP-API | 規約を未確認。Amazon の出品者アカウントが前提 |
| Keepa（Amazon の価格履歴） | 規約を未確認。有料 |
| 1688 | 公式ページで条件を確認できていない。企業開発者としての登録が必要とされる |
| AliExpress API | 使わない。[規約](https://terms.alicdn.com/legal-agreement/terms/suit_bu1_aliexpress/suit_bu1_aliexpress202201220006_10755.html)が、取得した情報を保存して第三者に見せることを禁じている |

## データベース

```bash
.venv/bin/python -m app.initdb                  # テーブル作成とデモ商品
.venv/bin/python -m app.initdb --schema-only    # テーブルだけ
.venv/bin/python scripts/dump_schema.py         # 参照用の schema.sql を作り直す
```

テストは一時的な SQLite を使います。PostgreSQL で試すには、空の DB を `TEST_DATABASE_URL` に指定します。
