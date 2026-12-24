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
| ログイン中 | `/watchlists` `/alerts` `/settings` |
| 運用者（`OPS_TOKEN`） | `/ingest/*` `/exchange-rates` `/monitoring/run` |

「誰でも」の API も、ログイン中ならその人の計算条件で計算します。AI を使うのはログイン中だけです。

## 計算

| ファイル | 内容 |
|---|---|
| `economics.py` | 推定利益・利益率・ROI・損益分岐価格 |
| `opportunity_engine.py` | 日本→中国と中国→日本を別々に採点し、高い方を選ぶ |
| `seasonality.py` | 需要のピーク月、仕入れ時期 |
| `forecast.py` | 月次履歴の直線傾向と季節変動を先へ延ばす。履歴が足りなければ返さない |
| `matching_engine.py` `similar.py` | 名称・型番・ブランドによる商品の照合、類似商品 |
| `oem.py` `brands.py` `keywords.py` | OEM の可能性、ブランド別集計、語ごとの市場差 |
| `research.py` | 上の計算を組み合わせ、画面が使う形にまとめる |
| `monitoring.py` | ウォッチリストを評価し、アラートを作る |

## データの取り込み

中国側の価格は人民元で受け取り、登録済みの為替で円に直します。

```bash
AUTH="Authorization: Bearer $OPS_TOKEN"; JSON="Content-Type: application/json"
curl -X POST localhost:8000/exchange-rates -H "$AUTH" -H "$JSON" -d '{"rate": 21.3}'
curl -X POST localhost:8000/ingest/fetch -H "$AUTH" -H "$JSON" -d '{"sourceName": "http", "query": "キャンプ用品"}'
```

`http` は JSON を返す API 用のひな形です。`DATA_SOURCE_URL`・`DATA_SOURCE_API_KEY`・`DATA_SOURCE_NAME` を設定し、
相手の形式に合わせて `app/datasources/http_source.py` の変換を直します。実在のデータ源とはまだつないでいません。

## データベース

```bash
.venv/bin/python -m app.initdb                  # テーブル作成とデモ商品
.venv/bin/python -m app.initdb --schema-only    # テーブルだけ
.venv/bin/python scripts/dump_schema.py         # 参照用の schema.sql を作り直す
```

テストは一時的な SQLite を使います。PostgreSQL で試すには、空の DB を `TEST_DATABASE_URL` に指定します。
