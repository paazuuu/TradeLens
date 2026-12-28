#!/bin/sh
# 起動時と 24 時間ごとに DB を /backups へ保存し、KEEP_DAYS 日より古いものを消す。
set -u
umask 077

while true; do
  file="/backups/tradelens-$(date -u +%Y%m%dT%H%M%SZ).dump"
  if pg_dump --format=custom --file="$file.part" && mv "$file.part" "$file"; then
    echo "saved $file"
    # 新しい保存に成功したときだけ古いものを消す。
    find /backups -name 'tradelens-*.dump' -mtime "+$KEEP_DAYS" -delete
  else
    echo "backup failed" >&2
    rm -f "$file.part"
  fi
  sleep 86400
done
