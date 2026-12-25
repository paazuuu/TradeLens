"""人民元の価格を残したまま、円換算と為替の影響を扱えているか。"""

from __future__ import annotations

from datetime import UTC, datetime

import pytest
from sqlalchemy import create_engine, inspect, text

from app import db, fx_risk, ingest
from app.catalog import PRODUCT_CATALOG
from app.economics import DEFAULT_COST_PARAMS, derive_economics_for
from app.schemas import ProductImport, TradeDirection
from tests.conftest import OPS, product_payload


def _import_months(session, months, **china):
    for month in months:
        payload = product_payload("p1")
        payload["china"].update(china)
        now = datetime(2026, month, 1, tzinfo=UTC)
        ingest.import_products(session, [ProductImport.model_validate(payload)], source="shop", now=now)


def test_yuan_prices_survive_a_rate_change(client, session):
    _import_months(session, [5])
    ingest.record_exchange_rate(session, 25)
    _import_months(session, [6])
    ingest.record_exchange_rate(session, 30)

    history = client.get("/products/p1/price-history").json()["china"]
    # 元の価格は変わっていないので、為替が動いても履歴は横ばいになる。
    assert [(p["priceCny"], p["price"]) for p in history] == [(100, 3000), (100, 3000)]
    [listed] = [o for o in client.get("/opportunities").json() if o["id"] == "p1"]
    assert (listed["chinaPriceCny"], listed["chinaPrice"]) == (100, 3000)


def test_china_forecast_is_in_yuan(client, session):
    ingest.record_exchange_rate(session, 25)
    # 日本で高く仕入れ、中国で高く売る商品にして、販売先を中国にする。
    _import_months(session, range(1, 9), price=1000)
    forecast = client.get("/products/p1/forecast").json()
    assert (forecast["market"], forecast["priceCurrency"]) == ("CN", "CNY")
    assert {p["value"] for p in forecast["priceForecast"]["points"]} == {1000}


def test_japanese_history_stays_in_yen(client, session):
    _import_months(session, [5])
    [point] = client.get("/products/p1/price-history").json()["japan"]
    assert (point["price"], point["priceCny"]) == (8000, None)


def test_the_rate_in_use_is_disclosed(client, sign_up):
    assert client.get("/products/opp-001").json()["exchangeRate"]["source"] == "default"
    headers = sign_up()
    client.put("/settings", json={"exchangeRate": 30}, headers=headers)
    mine = {"rate": 30, "source": "user", "asOf": None}
    assert client.get("/products/opp-001", headers=headers).json()["exchangeRate"] == mine
    assert client.get("/markets", headers=headers).json()["exchangeRate"] == mine


@pytest.mark.parametrize("direction", list(TradeDirection))
def test_break_even_rate_leaves_no_profit(direction):
    for entry in PRODUCT_CATALOG:
        rate = fx_risk.break_even_rate(entry, direction, DEFAULT_COST_PARAMS)
        if rate is None:
            continue
        china = entry.china.model_copy(update={"price": round(entry.china.original_cny * rate)})
        moved = entry.model_copy(update={"china": china})
        assert abs(derive_economics_for(moved, direction, DEFAULT_COST_PARAMS).estimated_profit) <= 3


def test_scenarios_show_which_way_the_rate_hurts(client):
    for product in client.get("/opportunities").json():
        detail = client.get(f"/products/{product['id']}").json()
        profits = [s["estimatedProfit"] for s in detail["fxScenarios"]]
        assert profits[2] == detail["economics"]["estimatedProfit"]
        # 円安（1 元が高くなる）は、中国からの仕入れには不利、中国での販売には有利。
        assert profits == sorted(profits, reverse=detail["bestDirection"] == "CN_TO_JP")


def test_products_priced_only_in_yen_have_no_yuan_figures(client):
    payload = product_payload("yen", china={"market": "CN", "price": 2000, "currency": "JPY"})
    client.post("/ingest/products", json=[payload], headers=OPS)
    detail = client.get("/products/yen").json()
    assert detail["china"]["originalCny"] is None
    assert (detail["fxScenarios"], detail["breakEvenExchangeRate"]) == ([], None)
    assert client.get("/markets").json()["overview"]["chinaAvgPriceCny"] is None


def test_databases_from_the_previous_version_gain_the_new_columns(tmp_path, monkeypatch):
    old = create_engine(f"sqlite:///{tmp_path}/old.db")
    db.Base.metadata.create_all(old)
    with old.begin() as connection:
        for column in ("original_price", "currency"):
            connection.execute(text(f"ALTER TABLE price_history DROP COLUMN {column}"))
        connection.execute(
            text(
                "INSERT INTO price_history (product_id, market, price, recorded_at) "
                "VALUES ('x', 'CN', 2100, '2026-05-01')"
            )
        )
    monkeypatch.setattr(db, "engine", old)
    db.init_db()
    db.init_db()
    assert {"original_price", "currency"} <= {c["name"] for c in inspect(old).get_columns("price_history")}
    with old.connect() as connection:
        assert connection.execute(text("SELECT price, original_price FROM price_history")).all() == [(2100, None)]
