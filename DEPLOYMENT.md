# デプロイ手順

```text
ブラウザ ──▶ Next.js（Vercel など）── API_URL ──▶ FastAPI（Docker）──▶ PostgreSQL
```

ブラウザは API を直接呼びません。ログインの印（トークン）は httpOnly Cookie に入れ、Next.js のサーバーが API へ渡します。

## バックエンド

```bash
export AUTH_SECRET="$(openssl rand -hex 32)"   # 必須。変えると全員がログインし直しになる
export OPS_TOKEN="$(openssl rand -hex 32)"     # 取り込み・為替・監視 API を使う場合
docker compose up --build
```

- 起動時にテーブルを作り、DB が空なら架空のデモ商品を入れます。実データだけで運用するなら `SEED_DEMO_DATA=false`。
- API は HTTPS の内側に置いてください。`docker-compose.yml` の DB パスワードは手元用です。公開環境では変えてください。

| 変数 | 説明 | 既定 |
|---|---|---|
| `DATABASE_URL` | 例 `postgresql+psycopg://user:pass@host:5432/db` | `sqlite:///./dev.db` |
| `APP_ENV` | `production` では `AUTH_SECRET` を必須にする（Docker イメージでは設定済み） | なし |
| `AUTH_SECRET` | JWT 署名鍵。32 文字以上 | なし（開発では起動ごとに乱数） |
| `AUTH_TOKEN_TTL_HOURS` | ログインの有効時間 | `72` |
| `OPS_TOKEN` | 運用 API のトークン。未設定なら運用 API は無効 | なし |
| `SEED_DEMO_DATA` | 空の DB にデモ商品を入れる | `true` |
| `EXCHANGE_RATE_SOURCE` | `ecb` は欧州中央銀行の参考レートを起動時と 6 時間ごとに取得。`off` は手動登録だけを使う | `ecb` |
| `MONITOR_INTERVAL_SECONDS` | 内蔵の定期監視の間隔。`0` で無効 | `0` |
| `SEASON_ALERT_DAYS` | 季節アラートを出す残り日数 | `60` |
| `CORS_ORIGINS` | ブラウザから API を直接呼ぶ場合だけ必要 | `http://localhost:3000` など |
| `ANTHROPIC_API_KEY` | カテゴリー分解・商品候補の生成に使う。未設定なら固定リスト | なし |
| `ANTHROPIC_MODEL` | 使用モデル | `backend/app/config.py` を参照 |

API を複数台で動かす場合は、内蔵の定期監視を切り、cron などから 1 か所だけ `/monitoring/run` を呼んでください。

```bash
curl -X POST "$API/monitoring/run" -H "Authorization: Bearer $OPS_TOKEN"
```

為替の取得先は `https://api.frankfurter.dev` です。外向き通信を制限している場合は許可してください。取得できないときは、最後に保存したレートを使い続けます。

## フロントエンド（Vercel）

1. リポジトリを読み込む（Next.js は自動で検出される）。
2. 環境変数 `API_URL` にバックエンドの URL を設定する。未設定ならデモとして動く。
3. ログインを必須にするなら `REQUIRE_AUTH=true`。

旧名の `NEXT_PUBLIC_API_URL`・`NEXT_PUBLIC_REQUIRE_AUTH` も読みますが、新しい名前を使ってください。

## 以前の版から上げるとき

- 本番では `AUTH_SECRET`（32 文字以上）がないと起動しません。以前の公開済みの既定値は使わないでください。
- 計算条件（為替・送料など）はユーザーごとの保存に変わりました。以前の全体共通の設定は引き継ぎません。
- 為替は自動で更新されます。手動で登録したレートを使い続けるなら `EXCHANGE_RATE_SOURCE=off` にしてください。
- `/settings` の応答で、`defaults.exchangeRate` が数値から `{rate, source, asOf}` に変わりました。
- 使わなくなったテーブルは自動では削除しません。
- ログイン画面の URL は `/auth/login`、登録は `/auth/register` です。

## 未対応

- マイグレーション（Alembic）。今は足りないテーブルと任意の列を起動時に追加するだけで、既存の列は変更しません。
- エラー監視とログの集約。
