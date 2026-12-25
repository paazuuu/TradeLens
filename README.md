# TradeLens（日中越境商品リサーチ）

日本と中国の価格・需要・競合を比べ、「どの商品を、どちらの国へ売ると利益が出そうか」を見つける Web アプリです。
送料・税・手数料を引いた推定利益と商機スコアを、決まった計算式で出します。画面は日本語と中国語を切り替えられます。

開発計画: [docs/development_plan.md](./docs/development_plan.md) ／ デプロイ: [DEPLOYMENT.md](./DEPLOYMENT.md) ／ API: [backend/README.md](./backend/README.md)

> **同梱の商品・価格・レビューはすべて架空です。** 実際の判断に使うには、自分で調べた価格や仕入先の見積もりを取り込んでください（[実データを使う](#実データを使う)）。

## 動かす

デモ（バックエンド不要）:

```bash
npm install
npm run dev        # http://localhost:3000
```

API・ログイン・保存まで使う場合は、別のターミナルでバックエンドも起動します。

```bash
cd backend
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/uvicorn app.main:app --reload --port 8000
```

```bash
cp .env.example .env.local   # API_URL=http://localhost:8000
npm run dev
```

インターネットに公開するときは、`OWNER_EMAIL` で見られる人を自分だけに限れます（[DEPLOYMENT.md](./DEPLOYMENT.md#見られる人を限る)）。

`API_URL` を設定した状態で API に接続できないときは、エラーを表示します（デモデータには切り替えません）。

## 実データを使う

| データ | 方法 |
|---|---|
| 為替（元→円） | 欧州中央銀行の参考レートを自動で取得（キー不要）。日付と出典は「計算条件」画面に表示 |
| 商品と価格 | 「データ取り込み」画面から CSV で登録。バックエンドに `OPS_TOKEN` の設定が必要 |

商品サイトからの自動取得は、まだつないでいません。列の一覧とひな形は「データ取り込み」画面にあります。

## 構成

```text
ブラウザ ── Next.js（画面・セッション Cookie）── FastAPI（計算・保存）── PostgreSQL / SQLite
```

| 場所 | 役割 |
|---|---|
| `backend/app/` | 利益・スコア・季節・予測などの計算はすべてここ。画面側に同じ計算を持たない |
| `src/server/` | API 呼び出し、デモデータ、Server Actions。ブラウザへは配らない |
| `src/app/(main)/dashboard/<画面>/` | 画面ごとの部品 |
| `src/lib/i18n/messages.ts` | 日本語・中国語の文言 |
| `src/lib/api/schema.d.ts`・`src/data/demo.json` | バックエンドから生成したファイル（手で編集しない） |

例外は商品詳細の利益シミュレーターです。入力のたびに再計算するため、同じ式を画面側にも置いています。

### API を変えたとき

```bash
cd backend && .venv/bin/python scripts/export_frontend.py && cd ..   # openapi.json と demo.json
npm run generate:api                                                 # 型
```

## 確認

```bash
npx biome check . && npx tsc --noEmit && npm run build
cd backend && .venv/bin/pip install -r requirements-dev.txt
.venv/bin/pytest && .venv/bin/ruff check . && .venv/bin/python scripts/export_frontend.py --check
```

## ライセンス

UI の土台は [next-shadcn-admin-dashboard](https://github.com/arhamkhnz/next-shadcn-admin-dashboard)（MIT License）です。詳しくは [NOTICE.md](./NOTICE.md)。
