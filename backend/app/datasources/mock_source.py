"""架空カタログを返すデータ源。空の DB への投入と、取り込み経路の動作確認に使う。"""

from __future__ import annotations

from ..catalog import DEMO_SOURCE, PRODUCT_CATALOG
from ..schemas import MarketPriceInput, MarketSnapshot, ProductImport


def _price(market: str, snap: MarketSnapshot) -> MarketPriceInput:
    return MarketPriceInput(
        market=market,
        price=snap.price if snap.original_cny is None else snap.original_cny,
        currency="JPY" if snap.original_cny is None else "CNY",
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
