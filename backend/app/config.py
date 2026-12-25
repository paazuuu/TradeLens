"""環境変数から読む実行時設定。値の検証と既定値をここに集約する。"""

from __future__ import annotations

import logging
import os
import secrets
from dataclasses import dataclass, field

logger = logging.getLogger("tradelens.config")

_MIN_SECRET_LENGTH = 32


def _auth_secret() -> str:
    """JWT 署名鍵。公開リポジトリに既定値を置くと誰でもトークンを偽造できるため、既定値は持たない。

    本番（APP_ENV=production）では未設定・短すぎる鍵を起動エラーにする。開発では起動ごとに
    乱数を使う（再起動するとログインし直しになる）。
    """
    secret = os.getenv("AUTH_SECRET", "")
    if len(secret) >= _MIN_SECRET_LENGTH:
        return secret
    if os.getenv("APP_ENV") == "production":
        raise RuntimeError(f"AUTH_SECRET must be set to at least {_MIN_SECRET_LENGTH} characters in production")
    if secret:
        logger.warning("AUTH_SECRET is shorter than %d characters; using a random one", _MIN_SECRET_LENGTH)
    return secrets.token_urlsafe(48)


_OPEN_TO_EVERYONE = "*"


def _owner_email() -> str:
    """このサイトを使える人のメールアドレス。"*" なら誰でも見られる。

    設定し忘れると価格が公開されるため、本番では未設定を起動エラーにする。開発では "*" とみなす。
    """
    owner = os.getenv("OWNER_EMAIL", "").strip().lower()
    if not owner:
        if os.getenv("APP_ENV") == "production":
            raise RuntimeError('OWNER_EMAIL must be set in production ("*" opens the site to everyone)')
        return _OPEN_TO_EVERYONE
    if owner != _OPEN_TO_EVERYONE and "@" not in owner:
        raise RuntimeError('OWNER_EMAIL must be an email address or "*"')
    return owner


@dataclass(frozen=True)
class Config:
    auth_secret: str = field(default_factory=_auth_secret, repr=False)
    token_ttl_hours: int = field(default_factory=lambda: int(os.getenv("AUTH_TOKEN_TTL_HOURS", "72")))
    owner_email: str = field(default_factory=_owner_email, repr=False)
    # 取り込み・為替・監視など運用 API 用の共有トークン。未設定なら運用 API は無効。
    ops_token: str = field(default_factory=lambda: os.getenv("OPS_TOKEN", ""), repr=False)
    cors_origins: tuple[str, ...] = field(
        default_factory=lambda: tuple(
            origin.strip()
            for origin in os.getenv("CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000").split(",")
            if origin.strip()
        )
    )
    seed_demo_data: bool = field(default_factory=lambda: os.getenv("SEED_DEMO_DATA", "true").lower() == "true")
    llm_model: str = field(default_factory=lambda: os.getenv("ANTHROPIC_MODEL", "claude-opus-5-6"))
    monitor_interval_seconds: int = field(default_factory=lambda: int(os.getenv("MONITOR_INTERVAL_SECONDS", "0")))
    # 為替の自動更新。"ecb" は欧州中央銀行の参考レート、"off" は手動登録だけを使う。
    exchange_rate_source: str = field(default_factory=lambda: os.getenv("EXCHANGE_RATE_SOURCE", "ecb").strip().lower())
    season_alert_days: int = field(default_factory=lambda: int(os.getenv("SEASON_ALERT_DAYS", "60")))

    @property
    def is_private(self) -> bool:
        """所有者だけが使える設定か。"""
        return self.owner_email != _OPEN_TO_EVERYONE

    def admits(self, email: str) -> bool:
        return not self.is_private or email.strip().lower() == self.owner_email

    def __post_init__(self) -> None:
        if self.exchange_rate_source not in ("ecb", "off"):
            raise RuntimeError('EXCHANGE_RATE_SOURCE must be "ecb" or "off"')


config = Config()
