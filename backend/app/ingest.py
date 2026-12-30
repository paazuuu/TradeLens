"""商品データの取り込み。ProductImport を products / market_prices / price_history へ反映する。

価格は原通貨のまま保存し、円換算は読み取り時に行う（repository）。price_history には、
現地通貨の価格と、その時点のレートで換算した円の両方を残す。
"""

from __future__ import annotations

from datetime import UTC, datetime

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from .catalog import DEMO_SOURCE
from .models import Alert, Category, ExchangeRate, MarketPrice, PriceHistory, Product, Trade, Watchlist
from .repository import UNKNOWN_CONFIDENCE, current_exchange_rate
from .schemas import ExchangeRateSource, IngestResponse, MarketPriceInput, ProductImport


def record_exchange_rate(
    session: Session, rate: float, source: ExchangeRateSource = "manual", as_of: datetime | None = None
) -> None:
    """CNY→JPY レートを追記する。最後に追記した行が現在のレートになる。"""
    session.add(
        ExchangeRate(
            base_currency="CNY",
            quote_currency="JPY",
            rate=rate,
            kind=source,
            checked_at=as_of or datetime.now(UTC),
        )
    )
    session.commit()


def _category(session: Session, name: str) -> Category:
    category = session.scalar(select(Category).where(Category.name == name))
    if category is None:
        category = Category(name=name)
        session.add(category)
        session.flush()
    return category


def _month_start(moment: datetime) -> datetime:
    return moment.replace(day=1, hour=0, minute=0, second=0, microsecond=0)


def _store_price(
    session: Session, product_id: str, price: MarketPriceInput, source: str, exchange_rate: float, now: datetime
) -> None:
    yen = round(price.price * exchange_rate) if price.currency == "CNY" else round(price.price)
    this_market = (MarketPrice.product_id == product_id, MarketPrice.market == price.market)
    session.execute(delete(MarketPrice).where(*this_market))
    session.add(
        MarketPrice(
            product_id=product_id,
            market=price.market,
            normalized_price=yen,
            original_price=price.price,
            currency=price.currency,
            competitors=price.competitors,
            demand_index=price.demand_index,
            review_count=price.review_count,
            source=price.source or source,
            source_url=price.source_url,
            checked_at=now,
        )
    )

    # 履歴は月に 1 点。同じ月の再取り込みは上書きし、月が変われば積み上がる。
    month = _month_start(now)
    history = (PriceHistory.product_id == product_id, PriceHistory.market == price.market)
    session.execute(delete(PriceHistory).where(*history, PriceHistory.recorded_at >= month))
    if source != DEMO_SOURCE:
        # 実データに切り替わった商品からは合成履歴を取り除く。混ざると予測が架空の値に引きずられる。
        session.execute(delete(PriceHistory).where(*history, PriceHistory.source == DEMO_SOURCE))
    session.add(
        PriceHistory(
            product_id=product_id,
            market=price.market,
            price=yen,
            original_price=price.price,
            currency=price.currency,
            demand_index=price.demand_index,
            source=source,
            recorded_at=month,
        )
    )


def import_products(
    session: Session, items: list[ProductImport], source: str, now: datetime | None = None
) -> IngestResponse:
    """商品を追加または更新する。途中で失敗した場合は 1 件も反映しない。"""
    now = now or datetime.now(UTC)
    exchange_rate = current_exchange_rate(session)

    for item in items:
        category = _category(session, item.category)
        product = session.get(Product, item.id)
        if product is None:
            product = Product(id=item.id)
            session.add(product)
        product.name = item.name
        product.brand = item.brand
        product.category_id = category.id
        product.sub_category = item.sub_category
        product.model = item.model
        product.size_tier = item.size_tier.value
        product.seasonality = item.seasonality.value
        product.risk = item.risk.value
        product.match_type = item.match_type.value
        product.match_confidence = UNKNOWN_CONFIDENCE if item.match_confidence is None else item.match_confidence
        product.image_url = item.image_url
        product.source = source
        product.retrieved_at = now
        session.flush()

        # 入れ違いで届いても、japan / china のどちらの欄に入っていたかを正とする。
        for market, price in (("JP", item.japan), ("CN", item.china)):
            _store_price(session, item.id, price.model_copy(update={"market": market}), source, exchange_rate, now)

    session.commit()
    return IngestResponse(imported=len(items), products=len(items), market_prices=len(items) * 2)


def delete_demo_products(session: Session) -> int:
    """架空のデモ商品を、履歴・アラート・ウォッチリストの登録・実績の記録ごと削除する。"""
    demo_ids = list(session.scalars(select(Product.id).where(Product.source == DEMO_SOURCE)))
    if not demo_ids:
        return 0
    session.execute(delete(Alert).where(Alert.product_id.in_(demo_ids)))
    session.execute(delete(Watchlist).where(Watchlist.kind == "product", Watchlist.value.in_(demo_ids)))
    session.execute(delete(Trade).where(Trade.product_id.in_(demo_ids)))
    session.execute(delete(PriceHistory).where(PriceHistory.product_id.in_(demo_ids)))
    session.execute(delete(MarketPrice).where(MarketPrice.product_id.in_(demo_ids)))
    session.execute(delete(Product).where(Product.id.in_(demo_ids)))
    session.commit()
    return len(demo_ids)
