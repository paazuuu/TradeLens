"""実績の記録。予測との差が正しく分かれ、わからないものを利益に数えないか。"""

from __future__ import annotations

import pytest

from app.ingest import delete_demo_products
from app.models import Trade

BUY = {
    "productId": "opp-001",
    "direction": "CN_TO_JP",
    "purchasedOn": "2026-10-01",
    "quantity": 10,
    "unitCost": 80,
    "exchangeRate": 21,
}


def _add(client, headers, **changes) -> dict:
    response = client.post("/trades", json=BUY | changes, headers=headers)
    assert response.status_code == 201, response.text
    return response.json()


def _summary(client, headers) -> dict:
    return client.get("/trades", headers=headers).json()["summary"]


def test_new_purchase_keeps_the_forecast_of_that_moment(client, sign_up):
    headers = sign_up()
    product = client.get("/products/opp-001", headers=headers).json()
    trade = _add(client, headers)
    economics = product["economics"]
    assert trade["plan"] == {
        "sellPrice": economics["sellPrice"],
        "purchasePrice": economics["cost"]["purchasePrice"],
        "costs": economics["totalCost"] - economics["cost"]["purchasePrice"],
        "profit": economics["estimatedProfit"],
        "score": product["score"],
        "verdict": product["buyCheck"]["verdict"],
    }
    assert (trade["status"], trade["balance"], trade["result"]) == ("selling", -16_800, None)

    # 後から計算条件を変えても、当時の予測は動かない。
    client.put("/settings", json={"intlShipping": 5000}, headers=headers)
    assert client.get("/trades", headers=headers).json()["trades"][0]["plan"] == trade["plan"]


@pytest.mark.parametrize(
    ("changes", "profit", "cause"),
    [
        ({"soldQuantity": 10, "salesTotal": 40_000, "costsTotal": 21_340}, 1_860, "sellPrice"),
        ({"soldQuantity": 10, "salesTotal": 49_800, "costsTotal": 30_000}, 3_000, "costs"),
        ({"soldQuantity": 10, "salesTotal": 49_800, "costsTotal": 21_340, "unitCost": 100}, 7_460, "purchasePrice"),
        ({"soldQuantity": 6, "salesTotal": 29_880, "costsTotal": 21_340, "closed": True}, -8_260, "unsold"),
        # 高く売れても、費用で損をしていれば原因は費用。
        ({"soldQuantity": 10, "salesTotal": 60_000, "costsTotal": 40_000}, 3_200, "costs"),
    ],
)
def test_difference_is_split_without_remainder(client, sign_up, changes, profit, cause):
    trade = _add(client, sign_up(), **changes)
    result = trade["result"]
    assert (trade["status"], result["profit"], result["mainCause"]) == ("finished", profit, cause)
    assert result["profit"] - result["plannedProfit"] == result["difference"] == sum(result["effects"].values())


def test_matching_the_forecast_has_no_cause(client, sign_up):
    headers = sign_up()
    plan = _add(client, headers, direction="JP_TO_CN")["plan"]
    changes = {
        "unitCost": plan["purchasePrice"],
        "exchangeRate": 1,
        "soldQuantity": 10,
        "salesTotal": plan["sellPrice"] * 10,
        "costsTotal": plan["costs"] * 10,
    }
    result = _add(client, headers, direction="JP_TO_CN", **changes)["result"]
    assert (result["difference"], result["mainCause"]) == (0, None)


def test_exports_convert_the_sales_and_not_the_purchase(client, sign_up):
    trade = _add(
        client,
        sign_up(),
        productId="opp-005",
        direction="JP_TO_CN",
        unitCost=7_000,
        soldQuantity=10,
        salesTotal=6_000,
        costsTotal=30_000,
    )
    assert trade["result"]["profit"] == 6_000 * 21 - 70_000 - 30_000


def test_summary_leaves_out_what_is_not_settled(client, sign_up):
    headers = sign_up()
    assert _summary(client, headers) == {
        "finished": 0,
        "selling": 0,
        "costsMissing": 0,
        "profit": 0,
        "plannedProfit": 0,
        "unrecovered": 0,
        "purchasePriceGap": None,
        "sellPriceGap": None,
        "costsGap": None,
        "unsoldRate": None,
        "byVerdict": [
            {"verdict": verdict, "trades": 0, "profitable": 0, "plannedProfit": 0, "profit": 0}
            for verdict in ("skip", "verify", "clear")
        ],
    }
    done = _add(client, headers, soldQuantity=8, salesTotal=35_856, costsTotal=20_000, closed=True)
    # 売り切ったが費用が未入力。このまま数えると、費用の分だけ儲かったように見える。
    assert _add(client, headers, soldQuantity=10, salesTotal=49_800)["status"] == "costsMissing"
    # 販売中。1 件は元を取り戻していて、もう 1 件はまだ。
    _add(client, headers, soldQuantity=9, salesTotal=44_000, costsTotal=20_000)
    _add(client, headers, soldQuantity=2, salesTotal=9_000)

    summary = _summary(client, headers)
    assert (summary["finished"], summary["selling"], summary["costsMissing"]) == (1, 2, 1)
    assert (summary["profit"], summary["plannedProfit"]) == (
        done["result"]["profit"],
        done["result"]["plannedProfit"],
    )
    assert summary["unrecovered"] == 16_800 - 9_000
    assert summary["sellPriceGap"] == pytest.approx(-0.10, abs=1e-9)
    assert summary["unsoldRate"] == pytest.approx(0.2)
    assert summary["byVerdict"][2] == {
        "verdict": "clear",
        "trades": 1,
        "profitable": 0,
        "plannedProfit": 11_260,
        "profit": -944,
    }


def test_editing_and_deleting(client, session, sign_up):
    alice, bob = sign_up("a@example.com"), sign_up("b@example.com")
    trade = _add(client, alice)
    path = f"/trades/{trade['id']}"
    update = {key: BUY[key] for key in ("purchasedOn", "quantity", "unitCost", "exchangeRate")} | {
        "soldQuantity": 10,
        "salesTotal": 49_800,
        "costsTotal": 0,
        "note": "まとめ買い",
    }
    assert client.put(path, json=update, headers=bob).status_code == 404
    assert client.delete(path, headers=bob).status_code == 404
    assert client.get("/trades", headers=bob).json()["trades"] == []

    edited = client.put(path, json=update, headers=alice).json()
    # 0 円と入力した費用は、未入力とは違う。
    assert (edited["status"], edited["result"]["profit"], edited["note"]) == ("finished", 33_000, "まとめ買い")
    assert edited["plan"] == trade["plan"]
    assert client.get("/trades", headers=alice).json()["trades"] == [edited]

    assert client.delete(path, headers=alice).status_code == 204
    assert session.query(Trade).count() == 0


@pytest.mark.parametrize(
    "changes",
    [
        {"quantity": 0},
        {"unitCost": 0},
        {"exchangeRate": 0},
        {"costsTotal": -1},
        {"soldQuantity": 11, "salesTotal": 100},
        {"soldQuantity": 3},
        {"salesTotal": 100},
        {"purchasedOn": "0202-10-01"},
        {"direction": "BOTH"},
    ],
)
def test_impossible_records_are_rejected(client, sign_up, changes):
    assert client.post("/trades", json=BUY | changes, headers=sign_up()).status_code == 422


def test_needs_login_and_a_known_product(client, sign_up):
    assert client.get("/trades").status_code == 401
    assert client.post("/trades", json=BUY).status_code == 401
    assert client.post("/trades", json=BUY | {"productId": "nope"}, headers=sign_up()).status_code == 404


def test_removing_demo_products_removes_their_records(client, session, sign_up):
    headers = sign_up()
    _add(client, headers)
    assert delete_demo_products(session) > 0
    assert client.get("/trades", headers=headers).json()["trades"] == []
