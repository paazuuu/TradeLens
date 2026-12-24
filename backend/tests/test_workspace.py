from __future__ import annotations

from datetime import UTC, datetime

from sqlalchemy import select

from app.models import Alert
from app.monitoring import run_monitoring

JUNE = datetime(2026, 6, 1, tzinfo=UTC)


def _profit(client, headers=None, product_id="opp-001"):
    return client.get(f"/products/{product_id}", headers=headers).json()["economics"]["estimatedProfit"]


def test_saving_untouched_settings_changes_nothing(client, sign_up):
    headers = sign_up()
    before = client.get("/opportunities", headers=headers).json()
    settings = client.get("/settings", headers=headers).json()["settings"]
    assert client.put("/settings", json=settings, headers=headers).status_code == 200
    assert client.get("/opportunities", headers=headers).json() == before


def test_settings_only_affect_their_owner(client, sign_up):
    alice, bob = sign_up("a@example.com"), sign_up("b@example.com")
    baseline = _profit(client)
    client.put("/settings", json={"intlShipping": 5000}, headers=alice)
    assert _profit(client, alice) == baseline - (5000 - 800)
    assert _profit(client, bob) == _profit(client) == baseline


def test_exchange_rate_setting_reprices_chinese_goods(client, sign_up):
    headers = sign_up()
    before = client.get("/products/opp-001", headers=headers).json()["china"]["price"]
    client.put("/settings", json={"exchangeRate": 42}, headers=headers)
    assert abs(client.get("/products/opp-001", headers=headers).json()["china"]["price"] - before * 2) <= 1


def test_settings_reject_impossible_values(client, sign_up):
    headers = sign_up()
    for bad in ({"exchangeRate": 0}, {"intlShipping": -1}, {"platformFeeRate": 101}, {"minScore": 101}):
        assert client.put("/settings", json=bad, headers=headers).status_code == 422


def test_watchlist(client, sign_up):
    alice, bob = sign_up("a@example.com"), sign_up("b@example.com")
    product = client.post("/watchlists", json={"kind": "product", "value": "opp-001"}, headers=alice).json()
    again = client.post("/watchlists", json={"kind": "product", "value": "opp-001"}, headers=alice).json()
    assert product == again and product["label"] == "折りたたみLEDランタン 充電式"
    unknown = client.post("/watchlists", json={"kind": "product", "value": "nope"}, headers=alice)
    assert unknown.status_code == 404
    assert client.get("/watchlists", headers=bob).json() == []
    assert client.delete(f"/watchlists/{product['id']}", headers=bob).status_code == 404
    assert client.delete(f"/watchlists/{product['id']}", headers=alice).status_code == 204
    assert client.get("/watchlists", headers=alice).json() == []


def test_alerts_use_the_owners_thresholds_and_do_not_repeat(client, session, sign_up):
    headers = sign_up()
    client.post("/watchlists", json={"kind": "category", "value": "キャンプ用品"}, headers=headers)
    client.put("/settings", json={"minScore": 60, "minMargin": 0}, headers=headers)

    first = run_monitoring(session, JUNE)
    alerts = client.get("/alerts", headers=headers).json()
    assert first.alerts_created == len(alerts)
    opportunities = [a for a in alerts if a["kind"] == "opportunity"]
    assert {a["productId"] for a in opportunities} == {"opp-001", "opp-005"}
    assert all(a["score"] >= 60 and a["previousScore"] is None for a in opportunities)
    seasons = [a for a in alerts if a["kind"] == "season"]
    assert seasons and all(a["daysToPeak"] == 44 for a in seasons)

    # 未読のままでも、読んだ後でも、状況が変わらなければ増えない。
    assert run_monitoring(session, JUNE).alerts_created == 0
    for alert in alerts:
        assert client.post(f"/alerts/{alert['id']}/read", headers=headers).status_code == 204
    session.expire_all()
    assert run_monitoring(session, JUNE).alerts_created == 0

    # 既読後にスコアが前回通知を上回ったら、実際の前回値つきで知らせる。
    row = session.scalar(select(Alert).where(Alert.product_id == "opp-001", Alert.kind == "opportunity"))
    row.payload = {**row.payload, "score": 61}
    session.commit()
    assert run_monitoring(session, JUNE).alerts_created == 1
    newest = client.get("/alerts", headers=headers).json()[0]
    assert (newest["previousScore"], newest["score"]) == (61, 67)


def test_season_alert_returns_the_next_year(client, session, sign_up):
    headers = sign_up()
    client.post("/watchlists", json={"kind": "product", "value": "opp-007"}, headers=headers)
    assert run_monitoring(session, JUNE).alerts_created == 1
    assert run_monitoring(session, datetime(2026, 7, 10, tzinfo=UTC)).alerts_created == 0
    assert run_monitoring(session, datetime(2027, 6, 1, tzinfo=UTC)).alerts_created == 1
