"""仕入れてよいかの点検（計画書 17・18）。スコアの高さとは別に、仕入れて失敗する理由を先に探す。

良い点と平均して薄めることはしない。スコアが高くても、当てはまる懸念はそのまま返す。
"""

from __future__ import annotations

import math
from datetime import UTC, datetime, timedelta

from .catalog import CatalogEntry
from .economics import CostParams, derive_economics_for, sell_market
from .schemas import (
    BuyCheck,
    BuyVerdict,
    ConcernCode,
    MatchType,
    PurchaseLimits,
    RiskLevel,
    TradeDirection,
)

# 仕入れてから売るまでに起こりうる「少し悪い」条件。画面の文言（messages.ts の buyCheck）と同じ値にする。
STRESS_SELL_DROP = 0.10
STRESS_FX_MOVE = 0.05
STALE_AFTER = timedelta(days=30)

_NOT_CONFIRMED_SAME = (MatchType.SIMILAR, MatchType.UNMATCHED)


def _stressed(entry: CatalogEntry, direction: TradeDirection) -> CatalogEntry:
    """売価が下がり、為替も不利に動いたときの価格。"""
    kept = 1 - STRESS_SELL_DROP
    if direction == TradeDirection.CN_TO_JP:
        japan, china = entry.japan.price * kept, entry.china.price * (1 + STRESS_FX_MOVE)
    else:
        japan, china = entry.japan.price, entry.china.price * (1 - STRESS_FX_MOVE) * kept
    return entry.model_copy(
        update={
            "japan": entry.japan.model_copy(update={"price": round(japan)}),
            "china": entry.china.model_copy(update={"price": round(china)}),
        }
    )


def _is_stale(entry: CatalogEntry, now: datetime) -> bool:
    for checked_at in (entry.japan.checked_at, entry.china.checked_at):
        if checked_at is None:
            continue
        # SQLite は UTC をタイムゾーンなしで返す。
        aware = checked_at if checked_at.tzinfo else checked_at.replace(tzinfo=UTC)
        if now - aware > STALE_AFTER:
            return True
    return False


def check(entry: CatalogEntry, direction: TradeDirection, costs: CostParams, now: datetime) -> BuyCheck:
    """懸念は、仕入れの判断に響く順に並べる。"""
    profit = derive_economics_for(entry, direction, costs).estimated_profit
    stressed_profit = derive_economics_for(_stressed(entry, direction), direction, costs).estimated_profit
    market = sell_market(entry, direction)

    concerns: list[ConcernCode] = []
    if profit <= 0:
        concerns.append(ConcernCode.LOSS)
    if entry.risk == RiskLevel.HIGH:
        concerns.append(ConcernCode.HIGH_RISK)
    if entry.match_type in _NOT_CONFIRMED_SAME:
        concerns.append(ConcernCode.NOT_SAME_PRODUCT)
    if profit > 0 and stressed_profit <= 0:
        concerns.append(ConcernCode.THIN_BUFFER)
    if market.demand_index is None and market.review_count is None:
        concerns.append(ConcernCode.DEMAND_UNKNOWN)
    if _is_stale(entry, now):
        concerns.append(ConcernCode.STALE_PRICE)

    verdict = BuyVerdict.VERIFY if concerns else BuyVerdict.CLEAR
    if profit <= 0:
        verdict = BuyVerdict.SKIP
    return BuyCheck(verdict=verdict, concerns=concerns, stressed_profit=stressed_profit)


def _max_purchase(entry: CatalogEntry, direction: TradeDirection, costs: CostParams) -> int | None:
    """赤字にならない仕入価格（円）の上限。ただで仕入れても赤字なら None。"""
    sell_price = sell_market(entry, direction).price
    kept = sell_price - round(sell_price * costs.platform_fee_rate) - round(sell_price * costs.other_rate)
    size = entry.size_tier
    fixed = costs.intl_shipping[size] + costs.domestic_shipping[size] + costs.packaging[size]
    limit = math.floor((kept - fixed) / (1 + costs.import_tax_rate))
    return limit if limit > 0 else None


def purchase_limits(
    entry: CatalogEntry, direction: TradeDirection, costs: CostParams, exchange_rate: float
) -> PurchaseLimits:
    """値下げ交渉の目安になる仕入価格の上限。中国から仕入れるなら元でも示す。"""
    break_even = _max_purchase(entry, direction, costs)
    safe = _max_purchase(_stressed(entry, direction), direction, costs)
    in_cny = direction == TradeDirection.CN_TO_JP and entry.china.original_cny is not None
    if safe is not None and direction == TradeDirection.CN_TO_JP:
        # 元高になった後の円で safe に収まるよう、今のレートでの金額に直す。
        safe = math.floor(safe / (1 + STRESS_FX_MOVE))

    def to_cny(yen: int | None) -> float | None:
        return math.floor(yen / exchange_rate * 100) / 100 if in_cny and yen is not None else None

    return PurchaseLimits(
        break_even=break_even, break_even_cny=to_cny(break_even), safe=safe, safe_cny=to_cny(safe)
    )
