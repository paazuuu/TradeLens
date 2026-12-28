#!/usr/bin/env bash
# TradeLens を VPS で動かす。初回は設定（.env）を作って起動し、2 回目からは今のコードで作り直して起動する。
set -euo pipefail
cd "$(dirname "$0")"

fail() { echo "エラー: $*" >&2; exit 1; }

command -v docker >/dev/null || fail "Docker がありません。https://docs.docker.com/engine/install/ の手順で入れてください。"
docker compose version >/dev/null 2>&1 || fail "docker compose（v2）が使えません。Docker の compose プラグインを入れてください。"
docker info >/dev/null 2>&1 || fail "Docker に接続できません。sudo を付けて実行するか、Docker が動いているか確かめてください。"

in_use() { (exec 3<>"/dev/tcp/127.0.0.1/$1") 2>/dev/null; }
secret() { od -An -N32 -tx1 /dev/urandom | tr -d ' \n'; }

if [ ! -f .env ]; then
  # DB のパスワードは最初の起動で決まる。.env だけを失った状態で作り直すと、データに入れなくなる。
  if docker volume inspect tradelens_pgdata >/dev/null 2>&1; then
    fail "以前のデータ（tradelens_pgdata）があるのに .env がありません。保管しておいた .env を戻してください。"
  fi

  read -rp "使う人（あなた）のメールアドレス: " email
  [[ "$email" =~ ^[^[:space:]@\'\"\$]+@[^[:space:]@\'\"\$]+\.[^[:space:]@\'\"\$]+$ ]] || fail "メールアドレスの形ではありません。"

  read -rp "TradeLens を開くドメイン（例 tradelens.example.com）: " domain
  [[ "$domain" =~ ^[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$ ]] || fail "ドメインは https:// を付けず、名前だけを入れてください。"

  profiles=https
  if in_use 80 || in_use 443; then
    profiles=
    echo "80 番か 443 番を使っているサービスがあるため、付属の Caddy は使いません。"
  fi

  port=3000
  while in_use "$port"; do port=$((port + 1)); done

  umask 077
  cat > .env <<EOF
# 秘密の値を含みます。人に見せず、控えを VPS の外に保管してください。
OWNER_EMAIL='$email'
DOMAIN=$domain
COMPOSE_PROFILES=$profiles
WEB_PORT=$port
DB_PASSWORD=$(secret)
AUTH_SECRET=$(secret)
OPS_TOKEN=$(secret)
EOF
  echo "設定を $(pwd)/.env に保存しました。"
fi

mkdir -p backups
chmod 700 backups
docker compose up -d --build --wait --remove-orphans

setting() { sed -n "s/^$1=//p" .env; }
echo
echo "起動しました。"
if [ -z "$(setting COMPOSE_PROFILES)" ]; then
  echo "お使いの Web サーバーで、https://$(setting DOMAIN) を http://127.0.0.1:$(setting WEB_PORT) へ転送してください。"
fi
echo "最初に https://$(setting DOMAIN)/auth/register を開き、アカウントを登録します。"
echo "登録と CSV の取り込みに使う運用トークンは、次のコマンドで表示できます:"
echo "  grep OPS_TOKEN $(pwd)/.env"
