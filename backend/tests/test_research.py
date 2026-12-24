from __future__ import annotations

from tests.conftest import OPS, product_payload


def _research(client, headers=None, **options):
    response = client.post("/research", json={"category": "キャンプ用品", **options}, headers=headers)
    assert response.status_code == 200, response.text
    return response.json()


def test_default_options_find_something(client):
    run = _research(client)
    assert run["result"]["productsAnalyzed"] == 12
    assert run["result"]["opportunitiesFound"] == len(run["matches"]) > 0


def test_category_limits_the_search(client):
    empty = _research(client, category="化粧品", minScore=0, minMargin=0)
    assert empty["result"]["productsAnalyzed"] == 0 and empty["matches"] == []

    client.post("/ingest/products", json=[product_payload("cos-1")], headers=OPS)
    found = _research(client, category="化粧品", minScore=0, minMargin=0)
    assert [match["id"] for match in found["matches"]] == ["cos-1"]
    sub = _research(client, category="ランタン", minScore=0, minMargin=0)
    assert {match["subCategory"] for match in sub["matches"]} == {"LEDランタン", "USBランタン", "ガスランタン"}


def test_filters_apply_to_every_match(client):
    run = _research(client, minScore=50, minMargin=12, direction="JP_TO_CN", includeOem=False)
    assert run["matches"] or run["result"]["opportunitiesFound"] == 0
    for match in run["matches"]:
        assert match["score"] >= 50 and match["marginRate"] >= 0.12
        assert match["bestDirection"] == "JP_TO_CN" and match["matchType"] != "OEM_CANDIDATE"


def test_results_of_a_signed_in_user_are_private(client, sign_up):
    owner, other = sign_up("a@example.com"), sign_up("b@example.com")
    path = f"/research/{_research(client, owner)['id']}"
    assert client.get(path, headers=owner).status_code == 200
    assert client.get(path, headers=other).status_code == 404
    assert client.get(path).status_code == 404
    assert client.get(f"/research/{_research(client)['id']}").status_code == 200


def test_every_screen_agrees_on_a_products_score(client, sign_up):
    """計算条件を変えても、一覧・詳細・類似候補・ブランド集計が同じ条件で計算される。"""
    headers = sign_up()
    client.put("/settings", json={"intlShipping": 2500, "platformFeeRate": 15}, headers=headers)
    ranking = {o["id"]: o for o in client.get("/opportunities", headers=headers).json()}
    default = {o["id"]: o for o in client.get("/opportunities").json()}
    assert ranking["opp-001"]["estimatedProfit"] != default["opp-001"]["estimatedProfit"]

    detail = client.get("/products/opp-001", headers=headers).json()
    assert detail["economics"]["estimatedProfit"] == ranking["opp-001"]["estimatedProfit"]
    for item in client.get("/products/opp-001/similar", headers=headers).json():
        assert (item["score"], item["estimatedProfit"]) == (
            ranking[item["id"]]["score"],
            ranking[item["id"]]["estimatedProfit"],
        )
    brands = client.get("/analytics/brands", headers=headers).json()
    assert sum(b["totalEstimatedProfit"] for b in brands) == sum(o["estimatedProfit"] for o in ranking.values())


def test_catalog_endpoints_respond_on_an_empty_catalog(client, session):
    from app.db import Base

    for table in reversed(Base.metadata.sorted_tables):
        session.execute(table.delete())
    session.commit()
    paths = (
        "/opportunities",
        "/markets",
        "/markets/keywords",
        "/seasonal",
        "/dashboard",
        "/analytics",
        "/analytics/brands",
    )
    for path in paths:
        assert client.get(path).status_code == 200, path


def test_unknown_product_is_404(client):
    for suffix in ("", "/price-history", "/forecast", "/oem-analysis", "/similar", "/reviews"):
        assert client.get(f"/products/nope{suffix}").status_code == 404
