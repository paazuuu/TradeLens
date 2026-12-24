from __future__ import annotations

from datetime import UTC, datetime

import pytest

from app import seasonality
from app.catalog import PRODUCT_CATALOG
from app.economics import DEFAULT_COST_PARAMS, derive_economics_for, derive_reasons
from app.forecast import Observation, extrapolate, month_index
from app.opportunity_engine import WEIGHTS, evaluate
from app.schemas import ReasonCode, Season, TradeDirection


def test_profit_adds_up():
    economics = derive_economics_for(PRODUCT_CATALOG[0], TradeDirection.CN_TO_JP, DEFAULT_COST_PARAMS)
    # 4980 - (1720 + 800 + 500 + 5% of 1720 + 10% of 4980 + 150 + 2% of 4980)
    assert economics.estimated_profit == 1126


def test_selling_at_the_break_even_price_earns_nothing():
    entry = PRODUCT_CATALOG[0]
    break_even = derive_economics_for(entry, TradeDirection.CN_TO_JP).break_even_sell_price
    assert break_even == 3700

    def profit_at(price: int) -> int:
        repriced = entry.model_copy(update={"japan": entry.japan.model_copy(update={"price": price})})
        return derive_economics_for(repriced, TradeDirection.CN_TO_JP).estimated_profit

    assert abs(profit_at(break_even)) <= 1  # 端数処理の誤差だけ
    assert profit_at(break_even - 50) < 0 < profit_at(break_even + 50)


def test_best_direction_has_the_higher_score():
    assert sum(WEIGHTS.values()) == pytest.approx(1)
    for entry in PRODUCT_CATALOG:
        result = evaluate(entry, DEFAULT_COST_PARAMS)
        assert result.best.score == max(result.jp_to_cn.score, result.cn_to_jp.score)
        assert 0 <= result.best.score <= 100


@pytest.mark.parametrize(
    ("today", "season", "days"),
    [
        ((2026, 7, 15), Season.SUMMER, 0),
        ((2026, 7, 16), Season.SUMMER, 364),
        ((2026, 12, 24), Season.SUMMER, 203),
        ((2026, 12, 1), Season.WINTER, 14),
        ((2026, 1, 1), Season.ALL_YEAR, None),
    ],
)
def test_days_until_peak(today, season, days):
    assert seasonality.days_until_peak(datetime(*today, 9, tzinfo=UTC), season) == days


def test_peak_reason_appears_only_near_the_peak():
    lantern = PRODUCT_CATALOG[0]
    economics = derive_economics_for(lantern, TradeDirection.CN_TO_JP, DEFAULT_COST_PARAMS)
    for days, expected in ((30, True), (203, False), (None, False)):
        reasons = derive_reasons(lantern, TradeDirection.CN_TO_JP, economics, days)
        assert (ReasonCode.SEASONAL_PEAK in reasons) is expected


def _history(value, season=Season.ALL_YEAR, months=12):
    start = month_index(2025, 9)
    return [
        Observation(i, value(i - start, seasonality.component(i % 12 + 1, season)))
        for i in range(start, start + months)
    ]


def test_forecast_continues_a_straight_line():
    series = extrapolate(_history(lambda x, _: 1000 + 10 * x), Season.ALL_YEAR, lower=0)
    assert [p.value for p in series.points] == [1120, 1130, 1140, 1150, 1160, 1170]
    assert (series.points[0].date, series.slope_per_month, series.fit) == ("2026-09", 10, 100)


def test_forecast_does_not_mistake_seasons_for_a_trend():
    series = extrapolate(_history(lambda x, s: 1000 + 100 * s, Season.SUMMER), Season.SUMMER, lower=0)
    assert series.slope_per_month == pytest.approx(0, abs=0.01)
    expected = [round(1000 + 100 * seasonality.component(m, Season.SUMMER)) for m in (9, 10, 11, 12, 1, 2)]
    assert [p.value for p in series.points] == expected


def test_forecast_respects_gaps_bounds_and_minimum_history():
    gappy = [obs for i, obs in enumerate(_history(lambda x, _: 90 + 2 * x)) if i not in (3, 4)]
    series = extrapolate(gappy, Season.ALL_YEAR, lower=0, upper=100)
    assert series.slope_per_month == 2 and {p.value for p in series.points} == {100}
    assert extrapolate(gappy[:7], Season.ALL_YEAR, lower=0) is None
