"""アカウント登録とログイン（STEP 19）。"""

from __future__ import annotations

import uuid

from fastapi import APIRouter, HTTPException
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from .. import auth
from ..config import config
from ..models import User
from ..schemas import LoginRequest, RegisterRequest, TokenResponse, UserOut
from .deps import CurrentUser, DbSession, RateLimiter

router = APIRouter(prefix="/auth", tags=["auth"])

# パスワードの総当たりを防ぐ。フロントのサーバー経由だと全員が同じ IP に見えるため、メールアドレス単位で数える。
_login_attempts = RateLimiter(limit=10, window_seconds=15 * 60)


def _user_out(user: User) -> UserOut:
    return UserOut(id=user.id, email=user.email, display_name=user.display_name)


def _token(user: User) -> TokenResponse:
    return TokenResponse(
        access_token=auth.create_token(user.id), expires_in=config.token_ttl_hours * 3600, user=_user_out(user)
    )


@router.post("/register", status_code=201)
def register(req: RegisterRequest, session: DbSession) -> TokenResponse:
    user = User(
        id=f"user-{uuid.uuid4().hex[:12]}",
        email=req.email.lower(),
        display_name=req.display_name,
        password_hash=auth.hash_password(req.password),
    )
    session.add(user)
    try:
        session.commit()
    except IntegrityError:
        raise HTTPException(status_code=409, detail="email already registered") from None
    return _token(user)


@router.post("/login")
def login(req: LoginRequest, session: DbSession) -> TokenResponse:
    email = req.email.strip().lower()
    _login_attempts.check(email)
    user = session.scalar(select(User).where(User.email == email))
    if not auth.verify_password(req.password, user.password_hash if user else None) or user is None:
        raise HTTPException(status_code=401, detail="invalid email or password")
    return _token(user)


@router.get("/me")
def me(user: CurrentUser) -> UserOut:
    return _user_out(user)
