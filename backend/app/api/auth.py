"""アカウント登録とログイン（STEP 19）。"""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from .. import auth
from ..config import config
from ..models import User
from ..schemas import AuthPolicy, LoginRequest, RegisterRequest, TokenResponse, UserOut
from .deps import BearerCredentials, CurrentUser, DbSession, RateLimiter, require_operator

router = APIRouter(prefix="/auth", tags=["auth"])

# パスワードの総当たりを防ぐ。フロントのサーバー経由だと全員が同じ IP に見えるため、メールアドレス単位で数える。
_login_attempts = RateLimiter(limit=10, window_seconds=15 * 60)


def _user_out(user: User) -> UserOut:
    return UserOut(id=user.id, email=user.email, display_name=user.display_name)


def _token(user: User) -> TokenResponse:
    return TokenResponse(
        access_token=auth.create_token(user.id), expires_in=config.token_ttl_hours * 3600, user=_user_out(user)
    )


def _require_registration_right(req: RegisterRequest, credentials: BearerCredentials) -> None:
    """所有者だけが使う設定では、運用トークンを持つ所有者本人の登録だけを受け付ける。

    メールアドレスだけで許すと、それを知る他人が先に登録できてしまう。
    """
    if not config.is_private:
        return
    require_operator(credentials)
    if not config.admits(req.email):
        raise HTTPException(status_code=403, detail="only the owner can register")


@router.get("/policy")
def auth_policy(session: DbSession) -> AuthPolicy:
    if not config.is_private:
        return AuthPolicy(login_required=False, can_register=True)
    owner_id = session.scalar(select(User.id).where(User.email == config.owner_email))
    return AuthPolicy(login_required=True, can_register=owner_id is None)


@router.post("/register", status_code=201, dependencies=[Depends(_require_registration_right)])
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
    user = session.scalar(select(User).where(User.email == email)) if config.admits(email) else None
    if not auth.verify_password(req.password, user.password_hash if user else None) or user is None:
        raise HTTPException(status_code=401, detail="invalid email or password")
    return _token(user)


@router.get("/me")
def me(user: CurrentUser) -> UserOut:
    return _user_out(user)
