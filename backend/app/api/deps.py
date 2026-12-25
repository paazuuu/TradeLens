"""ルーター共通の依存関係。認証・計算条件・利用回数の制限。"""

from __future__ import annotations

import hmac
import threading
import time
from collections import deque
from typing import Annotated

from fastapi import Depends, HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from .. import auth, repository
from ..catalog import CatalogEntry
from ..config import config
from ..db import get_session
from ..models import User
from ..repository import Assumptions

DbSession = Annotated[Session, Depends(get_session)]
BearerCredentials = Annotated[HTTPAuthorizationCredentials | None, Depends(HTTPBearer(auto_error=False))]


def _optional_user(credentials: BearerCredentials, session: DbSession) -> User | None:
    """有効なトークンがあればユーザー。無効・期限切れ・所有者以外は未ログインと同じに扱う。"""
    user_id = auth.decode_token(credentials.credentials) if credentials else None
    user = session.get(User, user_id) if user_id else None
    return user if user and config.admits(user.email) else None


OptionalUser = Annotated[User | None, Depends(_optional_user)]


def _current_user(user: OptionalUser) -> User:
    if user is None:
        raise HTTPException(status_code=401, detail="login required", headers={"WWW-Authenticate": "Bearer"})
    return user


CurrentUser = Annotated[User, Depends(_current_user)]


def require_access(user: OptionalUser) -> None:
    """所有者だけが使う設定なら、データを返す API のすべてにログインを求める。"""
    if config.is_private:
        _current_user(user)


def require_operator(credentials: BearerCredentials) -> None:
    """運用 API（取り込み・為替・監視）は OPS_TOKEN を持つ呼び出しだけに許す。"""
    if not config.ops_token:
        raise HTTPException(status_code=503, detail="operator API is disabled; set OPS_TOKEN to enable it")
    if credentials is None or not hmac.compare_digest(credentials.credentials.encode(), config.ops_token.encode()):
        raise HTTPException(status_code=401, detail="invalid operator token", headers={"WWW-Authenticate": "Bearer"})


def _assumptions(user: OptionalUser, session: DbSession) -> Assumptions:
    return repository.load_assumptions(session, user)


UserAssumptions = Annotated[Assumptions, Depends(_assumptions)]


def _product(product_id: str, assumptions: UserAssumptions, session: DbSession) -> CatalogEntry:
    entry = repository.load_entry(session, product_id, assumptions.exchange_rate)
    if entry is None:
        raise HTTPException(status_code=404, detail="product not found")
    return entry


ProductEntry = Annotated[CatalogEntry, Depends(_product)]


class RateLimiter:
    """プロセス内のスライディングウィンドウ制限。複数プロセスではプロセスごとの上限になる。"""

    _MAX_KEYS = 10_000

    def __init__(self, limit: int, window_seconds: float) -> None:
        self.limit = limit
        self.window = window_seconds
        self._hits: dict[str, deque[float]] = {}
        self._lock = threading.Lock()

    def check(self, key: str) -> None:
        now = time.monotonic()
        with self._lock:
            if key not in self._hits and len(self._hits) >= self._MAX_KEYS:
                self._hits = {k: hits for k, hits in self._hits.items() if hits and hits[-1] > now - self.window}
            hits = self._hits.setdefault(key, deque())
            while hits and hits[0] <= now - self.window:
                hits.popleft()
            if len(hits) >= self.limit:
                retry_after = str(int(hits[0] + self.window - now) + 1)
                raise HTTPException(status_code=429, detail="too many requests", headers={"Retry-After": retry_after})
            hits.append(now)


def client_address(request: Request) -> str:
    return request.client.host if request.client else "unknown"
