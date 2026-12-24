"""架空カタログを返すデータ源。空の DB への投入と、取り込み経路の動作確認に使う。"""

from __future__ import annotations

from ..catalog import DEMO_SOURCE, PRODUCT_CATALOG
from ..schemas import MarketPriceInput, MarketSnapshot, ProductImport

# カタログの中国価格は円表記。実データと同じ経路（CNY → 円換算）を通すため元へ戻す。
_DEMO_CNY_RATE = 21.0


def _price(market: str, snap: MarketSnapshot) -> MarketPriceInput:
    is_china = market == "CN"
    return MarketPriceInput(
        market=market,
        price=round(snap.price / _DEMO_CNY_RATE, 2) if is_china else snap.price,
        currency="CNY" if is_china else "JPY",
        competitors=snap.competitors,
        demand_index=snap.demand_index,
        review_count=snap.review_count,
    )


class MockDataSource:
    name = DEMO_SOURCE

    def fetch(self, query: str, limit: int = 20) -> list[ProductImport]:
        matched = [e for e in PRODUCT_CATALOG if not query or query in e.category or query in e.sub_category]
        return [
            ProductImport(
                **entry.model_dump(exclude={"japan", "china", "source", "retrieved_at"}),
                japan=_price("JP", entry.japan),
                china=_price("CN", entry.china),
            )
            for entry in matched[:limit]
        ]
