from __future__ import annotations

import threading

import httpx
import pytest

from app import exchange_rates, scheduler
from app.models import ExchangeRate
from tests.conftest import OPS, product_payload


@pytest.fixture
def ecb(monkeypatch):
    """参考レートの配信元を、実際の httpx を通したままテスト用の応答に差し替える。"""
    replies = {"json": {"date": "2026-12-24", "base": "CNY", "quote": "JPY", "rate": 24.248}}

    def handler(request):
        assert str(request.url) == exchange_rates.ECB_RATE_URL
        return httpx.Response(replies.get("status", 200), json=replies["json"])

    monkeypatch.setattr(exchange_rates.httpx, "get", httpx.Client(transport=httpx.MockTransport(handler)).get)
    return replies


def _defaults(client, sign_up):
    return client.get("/settings", headers=sign_up()).json()["defaults"]["exchangeRate"]


def test_placeholder_rate_is_labelled_as_such(client, sign_up):
    assert _defaults(client, sign_up) == {"rate": 21.0, "source": "default", "asOf": None}


def test_reference_rate_reprices_products_and_names_its_source(client, sign_up, ecb):
    client.post("/ingest/products", json=[product_payload("p1")], headers=OPS)
    refreshed = client.post("/exchange-rates/refresh", headers=OPS).json()
    assert refreshed == {"rate": 24.248, "source": "ecb", "asOf": "2026-12-24"} == _defaults(client, sign_up)
    assert client.get("/products/p1").json()["china"]["price"] == 2425


def test_the_same_reference_rate_is_stored_once(client, session, ecb):
    for _ in range(3):
        exchange_rates.refresh(session)
    assert session.query(ExchangeRate).filter_by(kind="ecb").count() == 1


def test_the_last_registered_rate_wins_even_if_its_date_is_older(client, sign_up, ecb):
    client.post("/exchange-rates", json={"rate": 30}, headers=OPS)
    client.post("/exchange-rates/refresh", headers=OPS)
    assert client.get("/settings", headers=sign_up()).json()["defaults"]["exchangeRate"]["source"] == "ecb"
    client.post("/exchange-rates", json={"rate": 31}, headers=OPS)
    assert client.get("/settings", headers=sign_up("b@example.com")).json()["defaults"]["exchangeRate"]["rate"] == 31


@pytest.mark.parametrize(
    "reply",
    [
        {"status": 503},
        {"json": {"message": "maintenance"}},
        {"json": {"date": "2026-12-24", "rate": 0}},
        {"json": {"date": "2999-01-01", "rate": 24}},
    ],
)
def test_a_failed_refresh_keeps_the_previous_rate(client, sign_up, ecb, reply):
    client.post("/exchange-rates/refresh", headers=OPS)
    ecb.update(reply)
    assert client.post("/exchange-rates/refresh", headers=OPS).status_code == 502
    assert _defaults(client, sign_up)["rate"] == 24.248


def test_scheduled_job_survives_a_failure(client):
    runs, done = [], threading.Event()

    def work(_session):
        runs.append(1)
        if len(runs) == 1:
            raise RuntimeError("offline")
        done.set()

    job = scheduler._Job("test", 0.01, work, run_now=True)
    job.start()
    assert done.wait(5)
    job.stop()
    job.join(5)
    assert not job.is_alive()
