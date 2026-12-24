"""商品・市場の参照 API。ログイン中はそのユーザーの計算条件で評価する。"""

from __future__ import annotations

import uuid
from datetime import UTC, datetime
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query

from .. import brands, demo, keywords, matching_engine, oem, opportunity_engine, repository, research, similar
from ..schemas import (
    AnalyticsResponse,
    BrandStat,
    DashboardResponse,
    KeywordGap,
    MarketsResponse,
    MatchRequest,
    MatchResult,
    OemAnalysis,
    Opportunity,
    PriceHistoryResponse,
    ProductDetail,
    ProductForecastResponse,
    ProfitSimulateRequest,
    ProfitSimulateResponse,
    ResearchJob,
    ResearchOptions,
    ResearchRun,
    ReviewAnalysis,
    SeasonalOpportunity,
    SimilarProduct,
    TradeDirection,
)
from .deps import DbSession, OptionalUser, ProductEntry, UserAssumptions

router = APIRouter()


def _evaluated(assumptions: UserAssumptions, session: DbSession) -> list[research.Evaluated]:
    return research.evaluate_all(repository.load_catalog(session, assumptions.exchange_rate), assumptions.costs)


EvaluatedCatalog = Annotated[list[research.Evaluated], Depends(_evaluated)]


@router.get("/opportunities", tags=["catalog"])
def get_opportunities(
    items: EvaluatedCatalog,
    direction: TradeDirection | None = None,
    min_score: Annotated[int, Query(ge=0, le=100)] = 0,
    min_margin: Annotated[float | None, Query(ge=0)] = None,
) -> list[Opportunity]:
    return [
        item.opportunity
        for item in items
        if (direction is None or item.best.direction == direction)
        and item.best.score >= min_score
        and (min_margin is None or item.best.economics.margin_rate * 100 >= min_margin)
    ]


@router.get("/products/{product_id}", tags=["products"])
def get_product(entry: ProductEntry, assumptions: UserAssumptions) -> ProductDetail:
    return research.product_detail(entry, assumptions.costs, datetime.now(UTC))


@router.get("/products/{product_id}/price-history", tags=["products"])
def get_price_history(entry: ProductEntry, session: DbSession) -> PriceHistoryResponse:
    japan = repository.load_price_history(session, entry.id, "JP")
    china = repository.load_price_history(session, entry.id, "CN")
    return research.price_history(entry.id, japan, china)


@router.get("/products/{product_id}/forecast", tags=["products"])
def get_forecast(entry: ProductEntry, assumptions: UserAssumptions, session: DbSession) -> ProductForecastResponse:
    direction = opportunity_engine.evaluate(entry, assumptions.costs).best.direction
    market = "JP" if direction == TradeDirection.CN_TO_JP else "CN"
    return research.product_forecast(entry, direction, repository.load_price_history(session, entry.id, market))


@router.get("/products/{product_id}/oem-analysis", tags=["products"])
def get_oem_analysis(entry: ProductEntry) -> OemAnalysis:
    return oem.analyze_oem(entry)


@router.get("/products/{product_id}/similar", tags=["products"])
def get_similar(
    entry: ProductEntry,
    assumptions: UserAssumptions,
    session: DbSession,
    limit: Annotated[int, Query(ge=1, le=20)] = 5,
) -> list[SimilarProduct]:
    entries = repository.load_catalog(session, assumptions.exchange_rate)
    return similar.find_similar(entry, entries, assumptions.costs, limit)


@router.get("/products/{product_id}/reviews", tags=["products"])
def get_reviews(entry: ProductEntry, assumptions: UserAssumptions) -> ReviewAnalysis | None:
    """レビュー分析。実レビュー本文は未接続のため、デモ商品の見本以外は null を返す。"""
    if not entry.is_demo:
        return None
    return demo.review_analysis(entry, opportunity_engine.evaluate(entry, assumptions.costs).best.direction)


@router.get("/markets", tags=["catalog"])
def get_markets(items: EvaluatedCatalog) -> MarketsResponse:
    return research.markets(items)


@router.get("/markets/keywords", tags=["catalog"])
def get_keyword_gaps(assumptions: UserAssumptions, session: DbSession) -> list[KeywordGap]:
    return keywords.keyword_gaps(repository.load_catalog(session, assumptions.exchange_rate))


@router.get("/seasonal", tags=["catalog"])
def get_seasonal(items: EvaluatedCatalog) -> list[SeasonalOpportunity]:
    return research.seasonal(items, datetime.now(UTC))


@router.get("/dashboard", tags=["catalog"])
def get_dashboard(items: EvaluatedCatalog) -> DashboardResponse:
    return research.dashboard(items, datetime.now(UTC))


@router.get("/analytics", tags=["catalog"])
def get_analytics(items: EvaluatedCatalog) -> AnalyticsResponse:
    return research.analytics(items)


@router.get("/analytics/brands", tags=["catalog"])
def get_brand_analysis(assumptions: UserAssumptions, session: DbSession) -> list[BrandStat]:
    return brands.brand_analysis(repository.load_catalog(session, assumptions.exchange_rate), assumptions.costs)


@router.post("/research", tags=["research"])
def create_research(
    options: ResearchOptions, items: EvaluatedCatalog, user: OptionalUser, session: DbSession
) -> ResearchRun:
    result, matches = research.run_research(options, items)
    job_id = f"job-{uuid.uuid4().hex}"
    repository.save_research_job(session, job_id, options, result, user)
    return ResearchRun(id=job_id, status="completed", options=options, result=result, matches=matches)


@router.get("/research/{job_id}", tags=["research"])
def get_research(job_id: str, user: OptionalUser, session: DbSession) -> ResearchJob:
    job = repository.load_research_job(session, job_id, user)
    if job is None:
        raise HTTPException(status_code=404, detail="research job not found")
    return job


@router.post("/profit/simulate", tags=["tools"])
def post_profit_simulate(req: ProfitSimulateRequest) -> ProfitSimulateResponse:
    costs = req.model_dump(exclude={"sell_price"})
    total_cost = sum(costs.values())
    profit = req.sell_price - total_cost
    return ProfitSimulateResponse(
        total_cost=total_cost,
        estimated_profit=profit,
        margin_rate=profit / req.sell_price if req.sell_price > 0 else 0.0,
        roi=profit / total_cost if total_cost > 0 else 0.0,
        break_even_sell_price=total_cost,
    )


@router.post("/matching", tags=["tools"])
def post_matching(req: MatchRequest) -> MatchResult:
    return matching_engine.match_products(req)
