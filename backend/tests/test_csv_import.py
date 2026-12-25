from __future__ import annotations

import pytest

from app import csv_import
from app.models import Alert, PriceHistory, Product
from app.monitoring import run_monitoring
from tests.conftest import OPS, product_payload

HEADER = "name,brand,category,japan_price,china_price"


def _post(client, text, **params):
    content = text if isinstance(text, bytes) else text.encode()
    response = client.post("/ingest/csv", content=content, params=params, headers={**OPS, "Content-Type": "text/csv"})
    assert response.status_code == 200, response.text
    return response.json()


def _found(result):
    return [(e["line"], e["column"], e["code"]) for e in result["errors"]]


def test_quotes_become_products_without_invented_values(client):
    text = (
        "\ufeffid,name,brand,category,japan_price,china_price,china_source,china_url,season\r\n"
        'q1,"保温ボトル, 500ml",OEM,キッチン,"￥2,980",１８.５元,仕入先A 見積,https://example.com/item/1,winter\r\n'
        ",,,,,,,,\r\n"
    )
    assert _post(client, text)["imported"] == 1
    product = client.get("/products/q1").json()
    assert (product["name"], product["seasonality"], product["isDemo"]) == ("保温ボトル, 500ml", "Winter", False)
    assert product["japan"]["price"] == 2980 and product["japan"]["source"] == "CSV"
    china = product["china"]
    assert (china["price"], china["originalCny"]) == (388, 18.5)
    assert (china["source"], china["sourceUrl"]) == ("仕入先A 見積", "https://example.com/item/1")
    assert china["checkedAt"]
    for unknown in (china["competitors"], china["demandIndex"], china["reviewCount"], product["matchConfidence"]):
        assert unknown is None
    assert client.get("/products/q1/oem-analysis").status_code == 200


def test_importing_again_updates_the_same_product(client, session):
    _post(client, f"{HEADER}\nボトル,ACME,キッチン,2000,20")
    _post(client, f"{HEADER}\nボトル,ACME,キッチン,2500,20")
    [product] = [o for o in client.get("/opportunities").json() if o["name"] == "ボトル"]
    assert product["japanPrice"] == 2500


def test_dry_run_and_errors_leave_the_catalog_untouched(client, session):
    before = session.query(Product).count()
    checked = _post(client, f"{HEADER}\nボトル,ACME,キッチン,2000,20", dry_run=True, remove_demo=True)
    assert (checked["validRows"], checked["imported"], checked["demoRemoved"]) == (1, 0, 0)
    assert checked["preview"][0]["name"] == "ボトル"

    bad = _post(client, f'{HEADER}\n良品,A,B,2000,20\n"改行\nあり",A,B,1,1\nx,A,B,,abc\n', remove_demo=True)
    assert _found(bad) == [(5, "japan_price", "missingValue"), (5, "china_price", "invalidValue")]
    assert bad["imported"] == 0 and session.query(Product).count() == before


@pytest.mark.parametrize(
    ("content", "expected"),
    [
        ("名前,価格\nx,1".encode("cp932"), (None, None, "notUtf8")),
        (b"x" * (csv_import.MAX_BYTES + 1), (None, None, "tooLarge")),
        ("", (1, "name", "missingColumn")),
        (HEADER, (None, None, "empty")),
        (f"{HEADER},colour\n", (1, "colour", "unknownColumn")),
        (f"{HEADER},name\n", (1, None, "duplicateColumn")),
        (f"{HEADER}\na,b,c,1,280,20", (2, None, "extraCells")),
        (f'{HEADER}\na,b,c,"12,5",20', (2, "japan_price", "invalidValue")),
        (f"{HEADER}\na,b,c,-5,20", (2, "japan_price", "invalidValue")),
        (f"{HEADER}\na,b,c,nan,20", (2, "japan_price", "invalidValue")),
        (f"{HEADER}\na,b,,10,20", (2, "category", "missingValue")),
        (f"{HEADER}\na,b,c,10,20\nA,b,c,10,30", (3, None, "duplicateProduct")),
        (f'{HEADER}\n"a,b,c,10,20', (2, None, "malformed")),
        (f"{HEADER},china_url\na,b,c,10,20,javascript:alert(1)", (2, "china_url", "invalidValue")),
        (HEADER + "\na,b,c,10,20" * (csv_import.MAX_ROWS + 1), (csv_import.MAX_ROWS + 2, None, "tooManyRows")),
    ],
)
def test_mistakes_are_reported_with_their_place(client, content, expected):
    result = _post(client, content)
    assert _found(result)[0] == expected and result["imported"] == 0


def test_demo_products_can_be_replaced_by_real_ones(client, session, sign_up):
    client.post("/ingest/products", json=[product_payload("kept")], headers=OPS)
    headers = sign_up()
    client.post("/watchlists", json={"kind": "product", "value": "opp-001"}, headers=headers)
    client.post("/watchlists", json={"kind": "product", "value": "kept"}, headers=headers)
    client.put("/settings", json={"minScore": 0, "minMargin": 0}, headers=headers)
    run_monitoring(session)
    assert session.query(Alert).filter_by(product_id="opp-001").count() > 0

    result = _post(client, f"{HEADER}\nボトル,ACME,キッチン,2000,20", remove_demo=True)
    assert result["imported"] == 1 and result["demoRemoved"] > 0
    assert {o["isDemo"] for o in client.get("/opportunities").json()} == {False}
    assert [w["value"] for w in client.get("/watchlists", headers=headers).json()] == ["kept"]
    assert session.query(PriceHistory).filter_by(source="mock-catalog").count() == 0
    assert all(a["productId"] == "kept" for a in client.get("/alerts", headers=headers).json())
