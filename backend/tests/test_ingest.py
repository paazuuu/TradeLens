from __future__ import annotations

from datetime import UTC, datetime

import httpx
import pytest

from app import ingest
from app.datasources import DataSourceError, http_source
from app.datasources.http_source import HttpDataSource
from app.schemas import ProductImport
from app.seed import seed_demo_data
from tests.conftest import OPS, product_payload


def _import(session, product_id, now, price=100.0):
    payload = product_payload(product_id)
    payload["china"]["price"] = price
    ingest.import_products(session, [ProductImport.model_validate(payload)], source="shop-api", now=now)


def test_new_exchange_rate_reprices_products_already_imported(client):
    client.post("/ingest/products", json=[product_payload("p1")], headers=OPS)
    assert client.get("/products/p1").json()["china"]["price"] == 2100
    client.post("/exchange-rates", json={"rate": 25}, headers=OPS)
    assert client.get("/products/p1").json()["china"]["price"] == 2500


def test_history_keeps_one_point_per_month(client, session):
    for month, day, price in ((5, 3, 100), (5, 28, 110), (6, 2, 120)):
        _import(session, "p1", datetime(2026, month, day, tzinfo=UTC), price)
    history = client.get("/products/p1/price-history").json()
    assert history["synthetic"] is False
    assert [(p["date"], p["price"]) for p in history["china"]] == [("2026-05", 2310), ("2026-06", 2520)]


def test_forecast_waits_for_enough_real_history(client, session):
    for month in range(1, 9):
        _import(session, "p1", datetime(2026, month, 1, tzinfo=UTC))
        forecast = client.get("/products/p1/forecast").json()
        assert forecast["availableMonths"] == month
        assert (forecast["priceForecast"] is None) is (month < forecast["requiredMonths"])


def test_real_data_replaces_synthetic_history(client):
    assert client.get("/products/opp-001/price-history").json()["synthetic"] is True
    client.post("/ingest/products", json=[product_payload("opp-001")], headers=OPS)
    history = client.get("/products/opp-001/price-history").json()
    assert history["synthetic"] is False and len(history["japan"]) == 1
    assert client.get("/products/opp-001").json()["isDemo"] is False
    assert client.get("/products/opp-001/reviews").json() is None


def test_missing_signals_are_neutral_not_perfect(client):
    unknown = product_payload("unknown")
    unknown["japan"] = {"market": "JP", "price": 5000}
    best = product_payload("best")
    best["japan"] = {"market": "JP", "price": 5000, "competitors": 0, "demandIndex": 100}
    assert client.post("/ingest/products", json=[unknown, best], headers=OPS).status_code == 200
    scores = {o["id"]: o["score"] for o in client.get("/opportunities").json()}
    assert scores["unknown"] < scores["best"]
    assert client.get("/products/unknown").json()["japan"]["competitors"] is None


@pytest.mark.parametrize("price", [0, -5])
def test_impossible_prices_are_rejected(client, price):
    payload = product_payload("p1", japan={"market": "JP", "price": price})
    assert client.post("/ingest/products", json=[payload], headers=OPS).status_code == 422


def test_demo_source_name_cannot_be_claimed(client):
    url = "/ingest/products?source=mock-catalog"
    assert client.post(url, json=[product_payload("p1")], headers=OPS).status_code == 422


def test_seeding_never_touches_an_existing_catalog(client, session):
    client.post("/ingest/products", json=[product_payload("p1")], headers=OPS)
    assert seed_demo_data(session) == 0
    assert client.get("/products/p1").status_code == 200


def _serve(monkeypatch, handler):
    """アダプタの通信を、実際の httpx を通したままテスト用の応答に差し替える。"""
    transport = httpx.MockTransport(handler)
    monkeypatch.setenv("DATA_SOURCE_URL", "https://shop.test/products")
    monkeypatch.setenv("DATA_SOURCE_API_KEY", "k")
    monkeypatch.setattr(http_source.httpx, "get", httpx.Client(transport=transport).get)


def test_http_source_skips_only_the_broken_record(monkeypatch):
    seen = {}

    def handler(request):
        seen.update(auth=request.headers["authorization"], query=dict(request.url.params))
        return httpx.Response(200, json={"items": [product_payload("ok"), {"id": "bad", "japan": {}}, "junk"]})

    _serve(monkeypatch, handler)
    assert [p.id for p in HttpDataSource().fetch("camp", 5)] == ["ok"]
    assert seen == {"auth": "Bearer k", "query": {"q": "camp", "limit": "5"}}


@pytest.mark.parametrize(
    "response", [httpx.Response(500), httpx.Response(200, text="<html>"), httpx.Response(200, json=1)]
)
def test_http_source_reports_failure_instead_of_zero_results(monkeypatch, response):
    _serve(monkeypatch, lambda request: response)
    with pytest.raises(DataSourceError):
        HttpDataSource().fetch("camp", 5)


def test_fetch_endpoint_surfaces_source_failure(client):
    response = client.post("/ingest/fetch", json={"sourceName": "http"}, headers=OPS)
    assert response.status_code == 502 and "DATA_SOURCE_URL" in response.json()["detail"]
    assert client.post("/ingest/fetch", json={"sourceName": "nope"}, headers=OPS).status_code == 404
