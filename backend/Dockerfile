# CrossBorder Opportunity AI — Backend（STEP 20 本番環境）
FROM python:3.13-slim

# 実行時の推奨環境変数。
ENV APP_ENV=production \
    PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

WORKDIR /app

# 依存を先に入れてレイヤキャッシュを効かせる。
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

# アプリ本体。
COPY app ./app

EXPOSE 8000

# root で動かさない。
RUN useradd --system --no-create-home app
USER app

# 起動時に lifespan がテーブルを作成し、空ならデモデータを投入する（SEED_DEMO_DATA=false で無効）。
# 待ち受けるポートは、PORT を指定するホスティング（Render など）ではその値、なければ 8000。
CMD ["sh", "-c", "exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
