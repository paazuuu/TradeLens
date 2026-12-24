"""認証（STEP 19）。Email/Password + JWT。

パスワードは PBKDF2-HMAC-SHA256（標準ライブラリ）でソルト付きハッシュ化する。
トークンは JWT（HS256）。秘密鍵は config.auth_secret。
"""

from __future__ import annotations

import base64
import hashlib
import hmac
import secrets
from datetime import UTC, datetime, timedelta

import jwt

from .config import config

# OWASP の PBKDF2-HMAC-SHA256 推奨値。既存ハッシュは保存済みの回数で検証される。
_PBKDF2_ITERATIONS = 600_000
_ALGO = "pbkdf2_sha256"


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, _PBKDF2_ITERATIONS)
    return f"{_ALGO}${_PBKDF2_ITERATIONS}${base64.b64encode(salt).decode()}${base64.b64encode(digest).decode()}"


def verify_password(password: str, stored: str | None) -> bool:
    """照合する。ユーザーが存在しなくても同じ計算をし、応答時間から登録の有無を推測させない。"""
    if not stored:
        hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), b"no-such-user", _PBKDF2_ITERATIONS)
        return False
    try:
        algo, iterations, salt_b64, hash_b64 = stored.split("$")
        if algo != _ALGO:
            return False
        salt = base64.b64decode(salt_b64)
        expected = base64.b64decode(hash_b64)
        digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, int(iterations))
        return hmac.compare_digest(digest, expected)
    except (ValueError, TypeError):
        return False


def create_token(user_id: str) -> str:
    now = datetime.now(UTC)
    payload = {"sub": user_id, "iat": now, "exp": now + timedelta(hours=config.token_ttl_hours)}
    return jwt.encode(payload, config.auth_secret, algorithm="HS256")


def decode_token(token: str) -> str | None:
    """トークンから user_id を返す。無効なら None。"""
    try:
        payload = jwt.decode(token, config.auth_secret, algorithms=["HS256"])
        sub = payload.get("sub")
        return str(sub) if sub else None
    except jwt.PyJWTError:
        return None
