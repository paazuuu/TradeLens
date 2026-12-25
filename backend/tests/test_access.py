"""所有者だけが使う設定（OWNER_EMAIL）で、他人に何も見えないか。"""

from __future__ import annotations

import subprocess
import sys
from dataclasses import replace

import pytest

from app.api import auth as auth_api
from app.api import deps
from app.main import app
from tests.conftest import OPS

OWNER = {"email": "Owner@Example.com", "password": "correct-horse"}
STRANGER = {"email": "stranger@example.com", "password": "correct-horse"}
# ログイン前に使う入口。これ以外に、誰でも読める API を増やさない。
PUBLIC_PATHS = {"/health", "/auth/policy", "/auth/login", "/auth/register"}


@pytest.fixture
def make_private(client, monkeypatch):
    def _make_private(**overrides):
        private = replace(deps.config, owner_email="owner@example.com", **overrides)
        monkeypatch.setattr(deps, "config", private)
        monkeypatch.setattr(auth_api, "config", private)

    return _make_private


def _bearer(response):
    return {"Authorization": f"Bearer {response.json()['accessToken']}"}


def test_every_api_refuses_visitors(client, make_private):
    make_private()
    checked = 0
    for path, operations in app.openapi()["paths"].items():
        for method in operations:
            if path in PUBLIC_PATHS:
                continue
            url = path.replace("{product_id}", "opp-001").replace("{item_id}", "1").replace("{alert_id}", "1")
            assert client.request(method, url).status_code == 401, (method, path)
            checked += 1
    assert checked > 20


def test_owner_sees_everything_after_registering_with_the_operator_token(client, make_private):
    make_private()
    assert client.get("/auth/policy").json() == {"loginRequired": True, "canRegister": True}
    owner = _bearer(client.post("/auth/register", json=OWNER, headers=OPS))
    assert client.get("/auth/policy").json() == {"loginRequired": True, "canRegister": False}
    for path in ("/opportunities", "/products/opp-001", "/markets", "/dashboard", "/watchlists"):
        assert client.get(path, headers=owner).status_code == 200
    assert client.get("/opportunities", headers=_bearer(client.post("/auth/login", json=OWNER))).status_code == 200


def test_nobody_else_can_register(client, make_private):
    make_private()
    # 所有者のメールアドレスを知っていても、運用トークンがなければ先回りできない。
    assert client.post("/auth/register", json=OWNER).status_code == 401
    assert client.post("/auth/register", json=STRANGER).status_code == 401
    assert client.post("/auth/register", json=STRANGER, headers=OPS).status_code == 403
    make_private(ops_token="")
    assert client.post("/auth/register", json=OWNER).status_code == 503


def test_accounts_made_while_open_lose_access(client, make_private):
    stranger = _bearer(client.post("/auth/register", json=STRANGER))
    assert client.get("/opportunities", headers=stranger).status_code == 200
    make_private()
    assert client.get("/opportunities", headers=stranger).status_code == 401
    assert client.get("/auth/me", headers=stranger).status_code == 401
    assert client.post("/auth/login", json=STRANGER).status_code == 401


def test_open_site_needs_no_login(client):
    assert client.get("/auth/policy").json() == {"loginRequired": False, "canRegister": True}
    assert client.get("/opportunities").status_code == 200


@pytest.mark.parametrize(
    ("app_env", "owner", "result"),
    [
        ("production", "", "error"),
        ("production", "not-an-email", "error"),
        ("production", " Me@Example.com ", "True"),
        ("production", "*", "False"),
        ("", "", "False"),
    ],
)
def test_production_never_opens_by_accident(app_env, owner, result):
    run = subprocess.run(
        [sys.executable, "-c", "from app.config import config; print(config.is_private)"],
        env={"APP_ENV": app_env, "OWNER_EMAIL": owner, "AUTH_SECRET": "x" * 32, "PATH": ""},
        capture_output=True,
        text=True,
    )
    assert (run.stdout.strip() if run.returncode == 0 else "error") == result
