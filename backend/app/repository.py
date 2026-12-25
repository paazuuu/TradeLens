"""DB の読み書き。ORM の行と、エンジンが受け取る値（CatalogEntry / Assumptions）を相互に変換する。"""

from __future__ import annotations

from dataclasses import dataclass, replace
from datetime import UTC

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from .catalog import DEMO_SOURCE, CatalogEntry
from .economics import DEFAULT_COST_PARAMS, CostParams
from .models import (
    CostRule,
    ExchangeRate,
    MarketPrice,
    PriceHistory,
    Product,
    User,
    UserSetting,
)
from .models import ResearchJob as ResearchJobRow
from .schemas import (
    ExchangeRateInfo,
    Market,
    MarketSnapshot,
    ResearchJob,
    ResearchOptions,
    ResearchResult,
    SettingsDefaults,
    SettingsOut,
    SizeTier,
    UserSettingsIn,
)

# 一度も取得・登録していないときの仮のレート。
DEFAULT_EXCHANGE_RATE = 21.0
# 「不明」を表す match_confidence の保存値。列が NOT NULL の既存 DB でもそのまま使えるようにする。
UNKNOWN_CONFIDENCE = -1


@dataclass(frozen=True)
class Assumptions:
    """計算の前提。標準値にユーザーの設定を重ねたもので、全画面がこれを共有する。"""

    costs: CostParams
    fx: ExchangeRateInfo
    min_margin: float
    min_score: int

    @property
    def exchange_rate(self) -> float:
        return self.fx.rate


# ---- 計算の前提 -------------------------------------------------------------


def load_exchange_rate(session: Session) -> ExchangeRateInfo:
    # 参考レートの日付は公表日で、手動登録より古いことがある。日付ではなく登録順で最新を選ぶ。
    row = session.scalar(
        select(ExchangeRate)
        .where(ExchangeRate.base_currency == "CNY", ExchangeRate.quote_currency == "JPY")
        .order_by(ExchangeRate.id.desc())
        .limit(1)
    )
    if row is None or row.kind == "default":
        return ExchangeRateInfo(rate=row.rate if row else DEFAULT_EXCHANGE_RATE, source="default", as_of=None)
    checked_at = row.checked_at.astimezone(UTC) if row.checked_at.tzinfo else row.checked_at
    # 以前の版の行（kind="current"）は、取得元の記録がないため手動登録として扱う。
    return ExchangeRateInfo(rate=row.rate, source="ecb" if row.kind == "ecb" else "manual", as_of=checked_at.date())


def current_exchange_rate(session: Session) -> float:
    return load_exchange_rate(session).rate


def _standard_costs(session: Session) -> CostParams:
    """標準コスト。cost_rules に全体共通の行があれば、そのサイズ帯の値で上書きする。"""
    costs = DEFAULT_COST_PARAMS
    rules = session.scalars(select(CostRule).where(CostRule.user_id.is_(None), CostRule.size_tier.is_not(None)))
    for rule in rules:
        tier = SizeTier(rule.size_tier)
        costs = replace(
            costs,
            intl_shipping={**costs.intl_shipping, tier: rule.intl_shipping},
            domestic_shipping={**costs.domestic_shipping, tier: rule.domestic_shipping},
            packaging={**costs.packaging, tier: rule.packaging},
            import_tax_rate=rule.import_tax_rate,
            platform_fee_rate=rule.platform_fee_rate,
            other_rate=rule.other_rate,
        )
    return costs


def load_settings(session: Session, user: User | None) -> UserSettingsIn:
    row = session.get(UserSetting, user.id) if user else None
    return UserSettingsIn.model_validate(row, from_attributes=True) if row else UserSettingsIn()


def save_settings(session: Session, user: User, settings: UserSettingsIn) -> None:
    session.merge(UserSetting(user_id=user.id, **settings.model_dump()))
    session.commit()


def describe_settings(session: Session, user: User) -> SettingsOut:
    costs = _standard_costs(session)
    return SettingsOut(
        settings=load_settings(session, user),
        defaults=SettingsDefaults(
            exchange_rate=load_exchange_rate(session),
            intl_shipping=costs.intl_shipping,
            domestic_shipping=costs.domestic_shipping,
            import_tax_rate=round(costs.import_tax_rate * 100, 4),
            platform_fee_rate=round(costs.platform_fee_rate * 100, 4),
        ),
    )


def load_assumptions(session: Session, user: User | None) -> Assumptions:
    settings = load_settings(session, user)
    costs = _standard_costs(session)
    if settings.intl_shipping is not None:
        costs = replace(costs, intl_shipping=dict.fromkeys(SizeTier, settings.intl_shipping))
    if settings.domestic_shipping is not None:
        costs = replace(costs, domestic_shipping=dict.fromkeys(SizeTier, settings.domestic_shipping))
    if settings.import_tax_rate is not None:
        costs = replace(costs, import_tax_rate=settings.import_tax_rate / 100)
    if settings.platform_fee_rate is not None:
        costs = replace(costs, platform_fee_rate=settings.platform_fee_rate / 100)
    own_rate = settings.exchange_rate
    return Assumptions(
        costs=costs,
        fx=ExchangeRateInfo(rate=own_rate, source="user", as_of=None) if own_rate else load_exchange_rate(session),
        min_margin=settings.min_margin,
        min_score=settings.min_score,
    )


# ---- 商品 -------------------------------------------------------------------


def _provenance(row: MarketPrice) -> dict:
    if row.source == DEMO_SOURCE:
        return {}
    return {
        "source": row.source,
        "source_url": row.source_url,
        "checked_at": row.checked_at,
    }


def _snapshot(row: MarketPrice, exchange_rate: float) -> MarketSnapshot:
    # 円換算は読み取り時に行う。取り込み後にレートを変えても、全商品へすぐ反映される。
    converted = row.currency == "CNY" and row.original_price is not None
    return MarketSnapshot(
        price=round(row.original_price * exchange_rate) if converted else row.normalized_price,
        competitors=row.competitors,
        demand_index=row.demand_index,
        review_count=row.review_count,
        original_cny=row.original_price if row.currency == "CNY" else None,
        **_provenance(row),
    )


def _to_entry(product: Product, exchange_rate: float) -> CatalogEntry | None:
    """両市場の価格がそろった商品だけを比較対象にする。"""
    prices = {row.market: row for row in product.market_prices}
    if not prices.keys() >= {"JP", "CN"}:
        return None
    return CatalogEntry(
        id=product.id,
        name=product.name,
        brand=product.brand,
        category=product.category.name if product.category else "",
        sub_category=product.sub_category,
        model=product.model,
        size_tier=product.size_tier,
        seasonality=product.seasonality,
        risk=product.risk,
        match_type=product.match_type,
        match_confidence=None if product.match_confidence == UNKNOWN_CONFIDENCE else product.match_confidence,
        image_url=product.image_url,
        source=product.source or "unknown",
        retrieved_at=product.retrieved_at,
        japan=_snapshot(prices["JP"], exchange_rate),
        china=_snapshot(prices["CN"], exchange_rate),
    )


_WITH_PRICES = (selectinload(Product.market_prices), selectinload(Product.category))


def load_catalog(session: Session, exchange_rate: float) -> list[CatalogEntry]:
    products = session.scalars(select(Product).options(*_WITH_PRICES).order_by(Product.id))
    return [entry for product in products if (entry := _to_entry(product, exchange_rate))]


def load_entry(session: Session, product_id: str, exchange_rate: float) -> CatalogEntry | None:
    product = session.get(Product, product_id, options=_WITH_PRICES)
    return _to_entry(product, exchange_rate) if product else None


def catalog_is_empty(session: Session) -> bool:
    return session.scalar(select(Product.id).limit(1)) is None


@dataclass(frozen=True)
class MarketHistory:
    rows: list[PriceHistory]

    @property
    def synthetic(self) -> bool:
        return any(row.source == DEMO_SOURCE for row in self.rows)


def load_price_history(session: Session, product_id: str, market: Market) -> MarketHistory:
    """月次履歴を古い順に返す。"""
    rows = session.scalars(
        select(PriceHistory)
        .where(PriceHistory.product_id == product_id, PriceHistory.market == market)
        .order_by(PriceHistory.recorded_at)
    )
    return MarketHistory(rows=list(rows))


# ---- リサーチ履歴 -----------------------------------------------------------


def save_research_job(
    session: Session, job_id: str, options: ResearchOptions, result: ResearchResult, user: User | None
) -> None:
    session.add(
        ResearchJobRow(
            id=job_id,
            user_id=user.id if user else None,
            category=options.category,
            options=options.model_dump(mode="json"),
            status="completed",
            **result.model_dump(),
        )
    )
    session.commit()


def load_research_job(session: Session, job_id: str, user: User | None) -> ResearchJob | None:
    """リサーチ結果を返す。ログインして実行した結果は本人だけが読める。"""
    row = session.get(ResearchJobRow, job_id)
    if row is None or (row.user_id is not None and (user is None or row.user_id != user.id)):
        return None
    return ResearchJob(
        id=row.id,
        status=row.status,
        options=ResearchOptions.model_validate(row.options or {"category": row.category}),
        result=ResearchResult.model_validate(row, from_attributes=True),
    )
