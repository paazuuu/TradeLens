"""共通フィクスチャ。テストごとに空の DB から始め、互いの書き込みに影響されないようにする。

既定は一時 SQLite。TEST_DATABASE_URL を与えるとその DB（PostgreSQL 等）で実行する。
対象 DB のテーブルはテストのたびに作り直されるので、専用の DB を指定すること。
"""

from __future__ import annotations

import os
import tempfile
from collections.abc import Callable, Iterator

# app は import 時に環境変数を読むため、先に設定する。
os.environ["DATABASE_URL"] = os.getenv("TEST_DATABASE_URL") or f"sqlite:///{tempfile.mkdtemp()}/test.db"
os.environ["AUTH_SECRET"] = "test-secret-that-is-long-enough-for-hs256"
os.environ["OPS_TOKEN"] = "test-ops-token"
os.environ["EXCHANGE_RATE_SOURCE"] = "off"
for name in ("ANTHROPIC_API_KEY", "ANTHROPIC_AUTH_TOKEN", "DATA_SOURCE_URL", "APP_ENV", "OWNER_EMAIL"):
    os.environ.pop(name, None)

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy.orm import Session  # noqa: E402

from app import auth  # noqa: E402
from app.db import Base, SessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402

Headers = dict[str, str]
OPS: Headers = {"Authorization": "Bearer test-ops-token"}


@pytest.fixture(autouse=True)
def fast_password_hashing(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(auth, "_PBKDF2_ITERATIONS", 1)


@pytest.fixture
def client() -> Iterator[TestClient]:
    """デモデータだけが入った状態の API。"""
    Base.metadata.drop_all(engine)
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def session(client: TestClient) -> Iterator[Session]:
    with SessionLocal() as db:
        yield db


@pytest.fixture
def sign_up(client: TestClient) -> Callable[[str], Headers]:
    def _sign_up(email: str = "user@example.com") -> Headers:
        response = client.post("/auth/register", json={"email": email, "password": "correct-horse"})
        assert response.status_code == 201, response.text
        return {"Authorization": f"Bearer {response.json()['accessToken']}"}

    return _sign_up


def product_payload(product_id: str, **overrides) -> dict:
    return {
        "id": product_id,
        "name": "テスト商品",
        "brand": "ACME",
        "category": "化粧品",
        "subCategory": "美容液",
        "japan": {"market": "JP", "price": 8000, "currency": "JPY", "demandIndex": 70, "competitors": 30},
        "china": {"market": "CN", "price": 100, "currency": "CNY", "demandIndex": 50, "competitors": 90},
        **overrides,
    }
