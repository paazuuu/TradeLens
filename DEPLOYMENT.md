# デプロイ手順

```text
ブラウザ ──▶ Next.js（Vercel など）── API_URL ──▶ FastAPI（Docker）──▶ PostgreSQL
```

ブラウザは API を直接呼びません。ログインの印（トークン）は httpOnly Cookie に入れ、Next.js のサーバーが API へ渡します。

## バックエンド

```bash
export AUTH_SECRET="$(openssl rand -hex 32)"   # 必須。変えると全員がログインし直しになる
export OWNER_EMAIL="you@example.com"           # 必須。使える人のメールアドレス
export OPS_TOKEN="$(openssl rand -hex 32)"     # アカウント登録と、取り込み・為替・監視 API に使う
docker compose up --build
```

- 起動時にテーブルを作り、DB が空なら架空のデモ商品を入れます。実データだけで運用するなら `SEED_DEMO_DATA=false`。
- API は HTTPS の内側に置いてください。`docker-compose.yml` の DB パスワードは手元用です。公開環境では変えてください。

| 変数 | 説明 | 既定 |
|---|---|---|
| `DATABASE_URL` | 例 `postgresql+psycopg://user:pass@host:5432/db` | `sqlite:///./dev.db` |
| `PORT` | API が待ち受けるポート（Docker イメージ） | `8000` |
| `APP_ENV` | `production` では `AUTH_SECRET` と `OWNER_EMAIL` を必須にする（Docker イメージでは設定済み） | なし |
| `AUTH_SECRET` | JWT 署名鍵。32 文字以上 | なし（開発では起動ごとに乱数） |
| `OWNER_EMAIL` | 使える人のメールアドレス。`*` なら誰でも閲覧・登録できる（[見られる人を限る](#見られる人を限る)） | なし（本番では必須、開発では `*` と同じ） |
| `AUTH_TOKEN_TTL_HOURS` | ログインの有効時間 | `72` |
| `OPS_TOKEN` | 運用 API と所有者のアカウント登録に使うトークン。未設定ならどちらもできない | なし |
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

### 見られる人を限る

`OWNER_EMAIL` にメールアドレスを設定すると、その人がログインしたときだけ API が商品や価格を返します。画面だけでなく、
API に直接アクセスした場合も同じです。

1. `OWNER_EMAIL` と `OPS_TOKEN` を設定して起動する。
2. `/auth/register` で、そのメールアドレスと `OPS_TOKEN` の値を入力して登録する。登録できるのは 1 人だけ。
3. 次からはメールアドレスとパスワードでログインする。

それ以外の人のアカウントは、以前に登録したものも使えなくなります（データは消えません）。
パスワードの再設定機能はないので、忘れないように保管してください。

## フロントエンド（Vercel）

1. リポジトリを読み込む（Next.js は自動で検出される）。
2. 環境変数 `API_URL` にバックエンドの URL を設定する。未設定ならデモとして動く。

画面は HTTPS で公開してください（Vercel では自動）。ログイン情報は暗号化された通信でしか保存しないため、
`http://192.168.x.x` のようなアドレスではログインできません。例外は、画面を動かしているパソコンで開く `http://localhost` だけです。

旧名の `NEXT_PUBLIC_API_URL` も読みますが、新しい名前を使ってください。

## 無料で公開する（Render と Neon）

自分だけで使うための、費用のかからない構成です。料金と制限は変わることがあるので、登録時に各サービスの規約と料金を確認してください。

```text
ブラウザ ──▶ 画面（Render Web Service）──▶ API（Render Web Service）──▶ PostgreSQL（Neon）
```

Render の無料 PostgreSQL は 30 日で期限が切れるため使いません。地域は、画面・API・DB をできるだけ近くにそろえます。Render では後から変更できません。

1. **Neon** でプロジェクトを作り（地域は Singapore など。後から変更できない）、Connect の画面で **Connection pooling をオフ**にして、
   接続 URL（`postgresql://` で始まり、ホスト名に `-pooler` が付かないもの）を控える。接続の管理は API 側で行うため、プールは使わない。
2. **Render** で API 用の Web Service を作る。種類は Docker、Root Directory は `backend`、プランは Free。環境変数は次のとおり。

   | 変数 | 値 |
   |---|---|
   | `DATABASE_URL` | Neon の接続 URL |
   | `OWNER_EMAIL` | 自分のメールアドレス |
   | `AUTH_SECRET` | 32 文字以上のランダムな値 |
   | `OPS_TOKEN` | 上とは別のランダムな値。API がインターネットに出るので、推測できない長さにする |
   | `SEED_DEMO_DATA` | 実データだけで使うなら `false` |

3. **Render** で画面用の Web Service を作る。種類は Node、Root Directory は空欄、プランは Free。
   - Build Command: `npm ci && npm run build`
   - Start Command: `npm run start`
   - 環境変数: `API_URL` に手順 2 の `https://` の URL、`NODE_VERSION` に `22`
4. 画面の URL の `/auth/register` を開き、所有者のアカウントを登録する（[見られる人を限る](#見られる人を限る)）。

知っておくこと:

- 無料の Web Service は 15 分使わないと止まり、次に開くとき画面と API がそれぞれ起動するまで 1〜2 分ほどかかります。
- 止まっている間は、為替の更新と定期監視も動きません。為替は API が起動するたびに取得します。
- 待ち時間をなくすなら、2 つの Web Service を有料プランにします。

## 以前の版から上げるとき

- 本番では `AUTH_SECRET`（32 文字以上）がないと起動しません。以前の公開済みの既定値は使わないでください。
- 本番では `OWNER_EMAIL` も必須になりました。今までどおり誰でも見られるようにするなら `*` を設定します。
- 画面側の `REQUIRE_AUTH` は廃止しました。API を守れないためです。代わりに `OWNER_EMAIL` を使ってください。
- 計算条件（為替・送料など）はユーザーごとの保存に変わりました。以前の全体共通の設定は引き継ぎません。
- 為替は自動で更新されます。手動で登録したレートを使い続けるなら `EXCHANGE_RATE_SOURCE=off` にしてください。
- `/settings` の応答で、`defaults.exchangeRate` が数値から `{rate, source, asOf}` に変わりました。
- 使わなくなったテーブルは自動では削除しません。
- ログイン画面の URL は `/auth/login`、登録は `/auth/register` です。

## 未対応

- マイグレーション（Alembic）。今は足りないテーブルと任意の列を起動時に追加するだけで、既存の列は変更しません。
- エラー監視とログの集約。
