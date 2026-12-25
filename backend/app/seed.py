"""空の DB へのデモデータ投入。既存の商品があるときは何もしない。"""

from __future__ import annotations

from datetime import UTC, datetime

from sqlalchemy import delete
from sqlalchemy.orm import Session

from . import demo
from .catalog import DEMO_SOURCE, PRODUCT_CATALOG
from .datasources.mock_source import MockDataSource
from .ingest import import_products, record_exchange_rate
from .models import PriceHistory
from .repository import DEFAULT_EXCHANGE_RATE, catalog_is_empty


def seed_demo_data(session: Session, now: datetime | None = None) -> int:
    """架空カタログを投入し、追加した商品数を返す。"""
    if not catalog_is_empty(session):
        return 0
    now = now or datetime.now(UTC)
    record_exchange_rate(session, DEFAULT_EXCHANGE_RATE, source="default")
    items = MockDataSource().fetch("", limit=len(PRODUCT_CATALOG))
    import_products(session, items, source=DEMO_SOURCE, now=now)

    session.execute(delete(PriceHistory).where(PriceHistory.source == DEMO_SOURCE))
    for entry in PRODUCT_CATALOG:
        for market in ("JP", "CN"):
            session.add_all(demo.price_history(entry, market, now))
    session.commit()
    return len(items)
