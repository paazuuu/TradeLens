from __future__ import annotations

import subprocess
import sys

import jwt
import pytest

from app.api import auth as auth_api
from app.api.deps import RateLimiter
from tests.conftest import OPS, product_payload

OPS_ENDPOINTS = [
    ("post", "/ingest/products", [product_payload("x")]),
    ("get", "/ingest/sources", None),
    ("post", "/ingest/fetch", {"sourceName": "mock"}),
    ("post", "/exchange-rates", {"rate": 22}),
    ("post", "/exchange-rates/refresh", None),
    ("post", "/ingest/csv", None),
    ("post", "/monitoring/run", None),
]
USER_ENDPOINTS = [
    ("get", "/auth/me", None),
    ("get", "/watchlists", None),
    ("post", "/watchlists", {"kind": "category", "value": "x"}),
    ("delete", "/watchlists/1", None),
    ("get", "/alerts", None),
    ("post", "/alerts/1/read", None),
    ("get", "/settings", None),
    ("put", "/settings", {}),
]


def _call(client, method, path, body, headers=None):
    return client.request(method, path, json=body, headers=headers)


@pytest.mark.parametrize(("method", "path", "body"), OPS_ENDPOINTS)
def test_ops_endpoints_reject_everyone_but_the_operator(client, sign_up, method, path, body):
    assert _call(client, method, path, body).status_code == 401
    assert _call(client, method, path, body, sign_up()).status_code == 401
    assert _call(client, method, path, body, OPS).status_code < 300


@pytest.mark.parametrize(("method", "path", "body"), USER_ENDPOINTS)
def test_user_endpoints_require_login(client, method, path, body):
    assert _call(client, method, path, body).status_code == 401


def test_register_and_login(client, sign_up):
    headers = sign_up("Person@Example.com")
    assert client.get("/auth/me", headers=headers).json()["email"] == "person@example.com"
    duplicate = {"email": "person@example.com", "password": "correct-horse"}
    assert client.post("/auth/register", json=duplicate).status_code == 409
    assert client.post("/auth/login", json=duplicate).status_code == 200
    assert client.post("/auth/login", json={**duplicate, "password": "wrong-pass"}).status_code == 401
    assert client.post("/auth/login", json={**duplicate, "email": "nobody@example.com"}).status_code == 401


@pytest.mark.parametrize(
    "body", [{"email": "no-at-sign", "password": "long-enough"}, {"email": "a@b.co", "password": "short"}]
)
def test_register_validates_input(client, body):
    assert client.post("/auth/register", json=body).status_code == 422


def test_token_signed_with_the_old_public_default_is_rejected(client, sign_up):
    user_id = client.get("/auth/me", headers=sign_up()).json()["id"]
    forged = jwt.encode({"sub": user_id}, "dev-insecure-secret-change-me", algorithm="HS256")
    assert client.get("/auth/me", headers={"Authorization": f"Bearer {forged}"}).status_code == 401


def test_repeated_logins_are_limited(client, monkeypatch):
    monkeypatch.setattr(auth_api, "_login_attempts", RateLimiter(limit=2, window_seconds=60))
    body = {"email": "target@example.com", "password": "guess-guess"}
    assert [client.post("/auth/login", json=body).status_code for _ in range(3)] == [401, 401, 429]
    assert client.post("/auth/login", json={**body, "email": "other@example.com"}).status_code == 401


def test_production_refuses_to_start_without_a_strong_secret():
    for secret, ok in (("", False), ("dev-insecure-secret-change-me", False), ("x" * 32, True)):
        run = subprocess.run(
            [sys.executable, "-c", "import app.config"],
            env={"APP_ENV": "production", "AUTH_SECRET": secret, "OWNER_EMAIL": "*", "PATH": ""},
            capture_output=True,
        )
        assert (run.returncode == 0) is ok
