"""画面が使う集計。CatalogEntry と計算条件だけを受け取り、DB や時計には触れない。"""

from __future__ import annotations

from collections import defaultdict
from collections.abc import Iterable
from dataclasses import dataclass
from datetime import UTC, datetime
from statistics import mean, median

from . import buy_check, fx_risk, opportunity_engine, seasonality
from .catalog import CatalogEntry
from .economics import CostParams, derive_reasons, price_gap_rate, sell_market
from .forecast import (
    REQUIRED_MONTHS,
    Observation,
    extrapolate,
    month_index,
    month_label,
)
from .models import PriceHistory
from .opportunity_engine import DirectionScore
from .repository import MarketHistory
from .schemas import (
    AnalyticsResponse,
    BuyCheck,
    BuyVerdict,
    DashboardKpis,
    DashboardResponse,
    DirectionSplit,
    ExchangeRateInfo,
    MarginBucket,
    MarketAggregate,
    MarketComparisonRow,
    MarketOverview,
    MarketSnapshot,
    MarketsResponse,
    MatchType,
    Opportunity,
    PriceHistoryResponse,
    ProductDetail,
    ProductForecastResponse,
    ProfitByProduct,
    ReasonCode,
    ResearchDirection,
    ResearchOptions,
    ResearchResult,
    Season,
    SeasonalOpportunity,
    SubCategoryScore,
    TimeSeriesPoint,
    TopListItem,
    TopOpportunity,
    TradeDirection,
)

# 「有望」として数えるスコアの下限。
PROMISING_SCORE = 60
_TOP = 5


@dataclass(frozen=True)
class Evaluated:
    """商品と、その有望方向での評価。"""

    entry: CatalogEntry
    best: DirectionScore
    check: BuyCheck

    @property
    def sell_market(self) -> MarketSnapshot:
        return sell_market(self.entry, self.best.direction)

    @property
    def opportunity(self) -> Opportunity:
        entry, best = self.entry, self.best
        return Opportunity(
            id=entry.id,
            name=entry.name,
            brand=entry.brand,
            category=entry.category,
            sub_category=entry.sub_category,
            image_url=entry.image_url,
            best_direction=best.direction,
            japan_price=entry.japan.price,
            china_price=entry.china.price,
            china_price_cny=entry.china.original_cny,
            price_gap_rate=price_gap_rate(entry),
            estimated_profit=best.economics.estimated_profit,
            margin_rate=best.economics.margin_rate,
            seasonality=entry.seasonality,
            risk=entry.risk,
            score=best.score,
            match_type=entry.match_type,
            match_confidence=entry.match_confidence,
            buy_check=self.check,
            is_demo=entry.is_demo,
        )


def evaluate(entry: CatalogEntry, costs: CostParams, now: datetime) -> Evaluated:
    best = opportunity_engine.evaluate(entry, costs).best
    return Evaluated(entry, best, buy_check.check(entry, best.direction, costs, now))


def evaluate_all(entries: Iterable[CatalogEntry], costs: CostParams, now: datetime) -> list[Evaluated]:
    """全商品をスコアの高い順に並べる。"""
    items = [evaluate(entry, costs, now) for entry in entries]
    return sorted(items, key=lambda item: item.best.score, reverse=True)


def reasons_for(item: Evaluated, now: datetime) -> list[ReasonCode]:
    days = seasonality.days_until_peak(now, item.entry.seasonality)
    return derive_reasons(item.entry, item.best.direction, item.best.economics, days)


# ---- 商品詳細 ---------------------------------------------------------------


def product_detail(entry: CatalogEntry, costs: CostParams, fx: ExchangeRateInfo, now: datetime) -> ProductDetail:
    item = evaluate(entry, costs, now)
    return ProductDetail(
        id=entry.id,
        name=entry.name,
        brand=entry.brand,
        category=entry.category,
        sub_category=entry.sub_category,
        model=entry.model,
        image_url=entry.image_url,
        best_direction=item.best.direction,
        seasonality=entry.seasonality,
        risk=entry.risk,
        match_type=entry.match_type,
        match_confidence=entry.match_confidence,
        score=item.best.score,
        japan=entry.japan,
        china=entry.china,
        price_gap_rate=price_gap_rate(entry),
        economics=item.best.economics,
        exchange_rate=fx,
        fx_scenarios=fx_risk.scenarios(entry, item.best.direction, costs, fx.rate),
        break_even_exchange_rate=fx_risk.break_even_rate(entry, item.best.direction, costs),
        reasons=reasons_for(item, now),
        buy_check=item.check,
        purchase_limits=buy_check.purchase_limits(entry, item.best.direction, costs, fx.rate),
        is_demo=entry.is_demo,
        source=entry.source,
        retrieved_at=entry.retrieved_at,
    )


def _index(row: PriceHistory) -> int:
    recorded = row.recorded_at
    # PostgreSQL は接続のタイムゾーンで返すことがある。UTC に戻さないと月初の記録が前月にずれる。
    if recorded.tzinfo is not None:
        recorded = recorded.astimezone(UTC)
    return month_index(recorded.year, recorded.month)


def _cny(row: PriceHistory) -> float | None:
    return row.original_price if row.currency == "CNY" else None


def _series(history: MarketHistory, rate: float) -> list[TimeSeriesPoint]:
    points = []
    for row in history.rows:
        cny = _cny(row)
        # 全期間を同じレートで換算し、為替の動きが値上げ・値下げに見えないようにする。
        price = row.price if cny is None else round(cny * rate)
        points.append(
            TimeSeriesPoint(date=month_label(_index(row)), price=price, price_cny=cny, demand=row.demand_index)
        )
    return points


def price_history(product_id: str, japan: MarketHistory, china: MarketHistory, rate: float) -> PriceHistoryResponse:
    return PriceHistoryResponse(
        product_id=product_id,
        synthetic=japan.synthetic or china.synthetic,
        japan=_series(japan, rate),
        china=_series(china, rate),
    )


def product_forecast(entry: CatalogEntry, direction: TradeDirection, history: MarketHistory) -> ProductForecastResponse:
    rows = history.rows
    # 人民元で残っていない古い記録が混ざるときだけ、円で計算する。
    in_cny = bool(rows) and all(_cny(row) is not None for row in rows)
    prices = [Observation(_index(row), _cny(row) if in_cny else row.price) for row in rows]
    demand = [Observation(_index(row), row.demand_index) for row in rows if row.demand_index is not None]
    return ProductForecastResponse(
        product_id=entry.id,
        market="JP" if direction == TradeDirection.CN_TO_JP else "CN",
        best_direction=direction,
        synthetic=history.synthetic,
        required_months=REQUIRED_MONTHS,
        available_months=len({obs.month_index for obs in prices}),
        price_currency="CNY" if in_cny else "JPY",
        price_forecast=extrapolate(prices, entry.seasonality, lower=0.01, digits=2)
        if in_cny
        else extrapolate(prices, entry.seasonality, lower=1),
        demand_forecast=extrapolate(demand, entry.seasonality, lower=0, upper=100),
    )


# ---- リサーチ ---------------------------------------------------------------


def run_research(options: ResearchOptions, items: list[Evaluated]) -> tuple[ResearchResult, list[Opportunity]]:
    """カテゴリーに該当する商品を条件で絞り込む。"""
    keyword = options.category.strip().casefold()
    in_scope = [
        item
        for item in items
        if keyword in item.entry.category.casefold() or keyword in item.entry.sub_category.casefold()
    ]
    matches = [
        item.opportunity
        for item in in_scope
        if (options.direction == ResearchDirection.BOTH or item.best.direction.value == options.direction.value)
        and item.best.score >= options.min_score
        and item.best.economics.margin_rate * 100 >= options.min_margin
        and (options.include_oem or item.entry.match_type != MatchType.OEM_CANDIDATE)
        and (options.include_similar or item.entry.match_type != MatchType.SIMILAR)
        and (options.include_seasonal or item.entry.seasonality == Season.ALL_YEAR)
    ]
    exports = sum(match.best_direction == TradeDirection.JP_TO_CN for match in matches)
    result = ResearchResult(
        products_analyzed=len(in_scope),
        opportunities_found=len(matches),
        jp_to_cn=exports,
        cn_to_jp=len(matches) - exports,
    )
    return result, matches


# ---- 市場・季節 -------------------------------------------------------------


def _mean(values: Iterable[int | None]) -> int | None:
    known = [value for value in values if value is not None]
    return round(mean(known)) if known else None


def _mean_cny(snapshots: Iterable[MarketSnapshot]) -> float | None:
    """人民元の平均。円でしか価格がわからない商品が混ざるときは出さない。"""
    prices = [snap.original_cny for snap in snapshots]
    return round(mean(prices), 2) if prices and None not in prices else None


def _aggregate(snapshots: list[MarketSnapshot]) -> MarketAggregate:
    prices = [snap.price for snap in snapshots]
    return MarketAggregate(
        avg_price=round(mean(prices)),
        avg_price_cny=_mean_cny(snapshots),
        median_price=round(median(prices)),
        avg_competitors=_mean(snap.competitors for snap in snapshots),
        avg_demand=_mean(snap.demand_index for snap in snapshots),
    )


def _dominant(directions: list[TradeDirection]) -> TradeDirection | None:
    exports = directions.count(TradeDirection.JP_TO_CN)
    imports = len(directions) - exports
    if exports == imports:
        return None
    return TradeDirection.JP_TO_CN if exports > imports else TradeDirection.CN_TO_JP


def _by_sub_category(items: list[Evaluated]) -> dict[str, list[Evaluated]]:
    groups: dict[str, list[Evaluated]] = defaultdict(list)
    for item in items:
        groups[item.entry.sub_category].append(item)
    return groups


def markets(items: list[Evaluated], fx: ExchangeRateInfo) -> MarketsResponse:
    japan = [item.entry.japan for item in items]
    china = [item.entry.china for item in items]
    overview = MarketOverview(
        japan_avg_price=_mean(snap.price for snap in japan) or 0,
        china_avg_price=_mean(snap.price for snap in china) or 0,
        china_avg_price_cny=_mean_cny(china),
        japan_avg_competitors=_mean(snap.competitors for snap in japan),
        china_avg_competitors=_mean(snap.competitors for snap in china),
        japan_avg_demand=_mean(snap.demand_index for snap in japan),
        china_avg_demand=_mean(snap.demand_index for snap in china),
    )
    comparison = [
        MarketComparisonRow(
            sub_category=name,
            product_count=len(group),
            japan=_aggregate([item.entry.japan for item in group]),
            china=_aggregate([item.entry.china for item in group]),
            avg_score=round(mean(item.best.score for item in group)),
            dominant_direction=_dominant([item.best.direction for item in group]),
        )
        for name, group in _by_sub_category(items).items()
    ]
    return MarketsResponse(
        exchange_rate=fx,
        overview=overview,
        comparison=sorted(comparison, key=lambda row: row.avg_score, reverse=True),
    )


def seasonal(items: list[Evaluated], now: datetime) -> list[SeasonalOpportunity]:
    """季節商品をピークの近い順に並べる。"""
    rows = []
    for item in items:
        entry, best = item.entry, item.best
        days = seasonality.days_until_peak(now, entry.seasonality)
        if days is None:
            continue
        urgency = seasonality.urgency(days)
        rows.append(
            SeasonalOpportunity(
                id=entry.id,
                name=entry.name,
                sub_category=entry.sub_category,
                best_direction=best.direction,
                season=entry.seasonality,
                peak_month=seasonality.PEAK_MONTH[entry.seasonality],
                days_to_peak=days,
                recommended_buy_month=seasonality.recommended_buy_month(entry.seasonality),
                urgency=urgency,
                current_score=best.score,
                estimated_profit=best.economics.estimated_profit,
            )
        )
    return sorted(rows, key=lambda row: row.days_to_peak)


# ---- ダッシュボード・分析 ---------------------------------------------------


def _top(items: list[Evaluated], value) -> list[TopListItem]:
    ranked = sorted(((value(item), item) for item in items), key=lambda pair: pair[0], reverse=True)
    return [
        TopListItem(id=item.entry.id, name=item.entry.name, direction=item.best.direction, value=amount)
        for amount, item in ranked[:_TOP]
    ]


def dashboard(items: list[Evaluated], now: datetime) -> DashboardResponse:
    promising = [item for item in items if item.best.score >= PROMISING_SCORE]
    exports = sum(item.best.direction == TradeDirection.JP_TO_CN for item in promising)
    seasonal_rows = seasonal(items, now)
    with_demand = [item for item in items if item.sell_market.demand_index is not None]

    top_opportunities = []
    for item in items[:_TOP]:
        reasons = reasons_for(item, now)
        top_opportunities.append(
            TopOpportunity(
                id=item.entry.id,
                name=item.entry.name,
                sub_category=item.entry.sub_category,
                best_direction=item.best.direction,
                score=item.best.score,
                estimated_profit=item.best.economics.estimated_profit,
                margin_rate=item.best.economics.margin_rate,
                top_reason=reasons[0] if reasons else None,
                buy_check=item.check,
            )
        )

    return DashboardResponse(
        kpis=DashboardKpis(
            total_products=len(items),
            promising=len(promising),
            promising_to_verify=sum(item.check.verdict == BuyVerdict.VERIFY for item in promising),
            jp_to_cn=exports,
            cn_to_jp=len(promising) - exports,
            seasonal=len(seasonal_rows),
            avg_margin=mean(item.best.economics.margin_rate for item in promising) if promising else 0.0,
        ),
        top_opportunities=top_opportunities,
        top_price_gap=_top(items, lambda item: price_gap_rate(item.entry)),
        top_margin=_top(items, lambda item: item.best.economics.margin_rate),
        top_demand=_top(with_demand, lambda item: float(item.sell_market.demand_index or 0)),
        top_seasonal=seasonal_rows[:_TOP],
    )


def analytics(items: list[Evaluated]) -> AnalyticsResponse:
    split = []
    for direction in TradeDirection:
        profits = [item.best.economics.estimated_profit for item in items if item.best.direction == direction]
        split.append(
            DirectionSplit(direction=direction, count=len(profits), avg_profit=round(mean(profits)) if profits else 0)
        )

    sub_scores = [
        SubCategoryScore(sub_category=name, avg_score=round(mean(i.best.score for i in group)), count=len(group))
        for name, group in _by_sub_category(items).items()
    ]

    margins = [item.best.economics.margin_rate * 100 for item in items]
    buckets = [
        MarginBucket(id="lt10", label="< 10%", count=sum(m < 10 for m in margins)),
        MarginBucket(id="10to20", label="10–20%", count=sum(10 <= m < 20 for m in margins)),
        MarginBucket(id="20to30", label="20–30%", count=sum(20 <= m < 30 for m in margins)),
        MarginBucket(id="gte30", label="30%+", count=sum(m >= 30 for m in margins)),
    ]

    by_profit = sorted(items, key=lambda item: item.best.economics.estimated_profit, reverse=True)
    return AnalyticsResponse(
        direction_split=split,
        sub_category_scores=sorted(sub_scores, key=lambda row: row.avg_score, reverse=True),
        margin_distribution=buckets,
        profit_by_product=[
            ProfitByProduct(
                id=item.entry.id,
                name=item.entry.name,
                estimated_profit=item.best.economics.estimated_profit,
                direction=item.best.direction,
            )
            for item in by_profit[:8]
        ],
    )
