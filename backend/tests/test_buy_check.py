"""スコアが高くても、仕入れて失敗する理由を隠さないか。"""

from __future__ import annotations

from datetime import UTC, datetime, timedelta

import pytest

from app import buy_check, research
from app.catalog import PRODUCT_CATALOG, CatalogEntry
from app.economics import DEFAULT_COST_PARAMS, derive_economics_for
from app.schemas import BuyVerdict, ConcernCode, MatchType, RiskLevel, TradeDirection

NOW = datetime(2026, 12, 30, tzinfo=UTC)
RATE = 21.0
CN_TO_JP, JP_TO_CN = TradeDirection.CN_TO_JP, TradeDirection.JP_TO_CN


def _entry(*, japan: dict | None = None, china: dict | None = None, **changes) -> CatalogEntry:
    """懸念のない商品（中国で仕入れて日本で売る）から、指定した点だけを変える。"""
    base = PRODUCT_CATALOG[0]
    return base.model_copy(
        update={
            "japan": base.japan.model_copy(update=japan or {}),
            "china": base.china.model_copy(update=china or {}),
            **changes,
        }
    )


def _concerns(entry: CatalogEntry, direction: TradeDirection = CN_TO_JP) -> list[ConcernCode]:
    return buy_check.check(entry, direction, DEFAULT_COST_PARAMS, NOW).concerns


def test_nothing_to_report():
    result = buy_check.check(_entry(), CN_TO_JP, DEFAULT_COST_PARAMS, NOW)
    assert (result.verdict, result.concerns) == (BuyVerdict.CLEAR, [])
    assert result.stressed_profit > 0


@pytest.mark.parametrize(
    ("entry", "expected"),
    [
        (_entry(risk=RiskLevel.HIGH), ConcernCode.HIGH_RISK),
        (_entry(match_type=MatchType.SIMILAR), ConcernCode.NOT_SAME_PRODUCT),
        (_entry(japan={"price": 3900}), ConcernCode.THIN_BUFFER),
        (_entry(japan={"demand_index": None, "review_count": None}), ConcernCode.DEMAND_UNKNOWN),
        (_entry(china={"checked_at": NOW - timedelta(days=31)}), ConcernCode.STALE_PRICE),
        # SQLite から読んだ、タイムゾーンのない日時。
        (_entry(china={"checked_at": datetime(2026, 11, 1)}), ConcernCode.STALE_PRICE),
    ],
)
def test_each_concern_needs_checking(entry, expected):
    result = buy_check.check(entry, CN_TO_JP, DEFAULT_COST_PARAMS, NOW)
    assert (result.verdict, result.concerns) == (BuyVerdict.VERIFY, [expected])


def test_recent_prices_and_known_reviews_are_enough():
    assert _concerns(_entry(china={"checked_at": NOW - timedelta(days=30)})) == []
    assert _concerns(_entry(japan={"demand_index": None})) == []


def test_a_loss_is_skipped_whatever_else_is_true():
    result = buy_check.check(_entry(japan={"price": 3000}, risk=RiskLevel.HIGH), CN_TO_JP, DEFAULT_COST_PARAMS, NOW)
    assert result.verdict == BuyVerdict.SKIP
    assert result.concerns == [ConcernCode.LOSS, ConcernCode.HIGH_RISK]


@pytest.mark.parametrize("entry", PRODUCT_CATALOG, ids=lambda entry: entry.id)
@pytest.mark.parametrize("direction", [CN_TO_JP, JP_TO_CN])
def test_purchase_limits_are_the_edge_of_a_loss(entry, direction):
    limits = buy_check.purchase_limits(entry, direction, DEFAULT_COST_PARAMS, RATE)
    buy_side = "china" if direction == CN_TO_JP else "japan"

    def buying_at(price: int) -> CatalogEntry:
        return entry.model_copy(update={buy_side: getattr(entry, buy_side).model_copy(update={"price": price})})

    def profit(price: int) -> int:
        return derive_economics_for(buying_at(price), direction, DEFAULT_COST_PARAMS).estimated_profit

    def stressed(price: int) -> int:
        return buy_check.check(buying_at(price), direction, DEFAULT_COST_PARAMS, NOW).stressed_profit

    # 円未満の丸めで 1〜2 円は前後する。
    if limits.break_even is not None:
        assert profit(limits.break_even) >= 0 > profit(limits.break_even + 3)
    if limits.safe is not None:
        assert stressed(limits.safe) >= 0 > stressed(limits.safe + 3)
        assert limits.safe < limits.break_even


def test_limits_are_in_yuan_only_when_buying_in_china():
    imported = buy_check.purchase_limits(_entry(), CN_TO_JP, DEFAULT_COST_PARAMS, RATE)
    assert imported.break_even_cny * RATE == pytest.approx(imported.break_even, abs=RATE / 100)
    exported = buy_check.purchase_limits(_entry(), JP_TO_CN, DEFAULT_COST_PARAMS, RATE)
    assert exported.break_even_cny is None and exported.safe_cny is None


def test_no_limit_when_even_a_free_product_loses_money():
    limits = buy_check.purchase_limits(_entry(japan={"price": 1000}), CN_TO_JP, DEFAULT_COST_PARAMS, RATE)
    assert (limits.break_even, limits.break_even_cny, limits.safe, limits.safe_cny) == (None, None, None, None)


def test_a_high_score_does_not_hide_the_concern(client):
    """有望に数える商品でも、規制の確認が要ることを一覧・詳細・集計のすべてで示す。"""
    [listed] = [o for o in client.get("/opportunities").json() if o["id"] == "opp-005"]
    assert listed["score"] >= research.PROMISING_SCORE
    assert listed["buyCheck"]["verdict"] == "verify"
    assert "highRisk" in listed["buyCheck"]["concerns"]
    assert client.get("/products/opp-005").json()["buyCheck"] == listed["buyCheck"]

    dashboard = client.get("/dashboard").json()
    [top] = [o for o in dashboard["topOpportunities"] if o["id"] == "opp-005"]
    assert top["buyCheck"] == listed["buyCheck"]
    assert dashboard["kpis"]["promisingToVerify"] == 1
