"""実際の仕入れと販売を、記録した時点の予測と比べる。DB や時計には触れない。"""

from __future__ import annotations

from collections.abc import Iterable
from datetime import datetime

from . import buy_check, opportunity_engine
from .catalog import CatalogEntry
from .economics import CostParams
from .models import Trade
from .schemas import (
    BuyVerdict,
    TradeCause,
    TradeDirection,
    TradeEffects,
    TradeOut,
    TradePlan,
    TradeResult,
    TradeStatus,
    TradeSummary,
    VerdictResult,
)


def plan(entry: CatalogEntry, direction: TradeDirection, costs: CostParams, now: datetime) -> TradePlan:
    """実際に選んだ向きでの、1 個あたりの予測。有望方向とは限らない。"""
    evaluation = opportunity_engine.evaluate(entry, costs)
    chosen = evaluation.cn_to_jp if direction == TradeDirection.CN_TO_JP else evaluation.jp_to_cn
    economics = chosen.economics
    return TradePlan(
        sell_price=economics.sell_price,
        purchase_price=economics.cost.purchase_price,
        costs=economics.total_cost - economics.cost.purchase_price,
        profit=economics.estimated_profit,
        score=chosen.score,
        verdict=buy_check.check(entry, direction, costs, now).verdict,
    )


def _purchase_yen(trade: Trade | TradeOut) -> int:
    rate = trade.exchange_rate if trade.direction == TradeDirection.CN_TO_JP else 1
    return round(trade.unit_cost * trade.quantity * rate)


def _sales_yen(trade: Trade | TradeOut) -> int:
    rate = trade.exchange_rate if trade.direction == TradeDirection.JP_TO_CN else 1
    return round(trade.sales_total * rate)


def _result(trade: Trade, planned: TradePlan, costs_total: int) -> TradeResult:
    purchase, sales = _purchase_yen(trade), _sales_yen(trade)
    profit = sales - purchase - costs_total
    planned_profit = planned.profit * trade.quantity
    difference = profit - planned_profit
    effects = {
        TradeCause.PURCHASE_PRICE: planned.purchase_price * trade.quantity - purchase,
        TradeCause.SELL_PRICE: sales - planned.sell_price * trade.sold_quantity,
        TradeCause.COSTS: planned.costs * trade.quantity - costs_total,
        TradeCause.UNSOLD: -planned.sell_price * (trade.quantity - trade.sold_quantity),
    }
    # 損の話をしているときに、得をした項目を原因に挙げない（逆も同じ）。
    main_cause = max(effects, key=lambda cause: effects[cause] * difference) if difference else None
    return TradeResult(
        profit=profit,
        planned_profit=planned_profit,
        difference=difference,
        effects=TradeEffects.model_validate(effects),
        main_cause=main_cause,
    )


def describe(trade: Trade, product_name: str) -> TradeOut:
    planned = TradePlan(
        sell_price=trade.planned_sell_price,
        purchase_price=trade.planned_purchase_price,
        costs=trade.planned_costs,
        profit=trade.planned_sell_price - trade.planned_purchase_price - trade.planned_costs,
        score=trade.planned_score,
        verdict=BuyVerdict(trade.planned_verdict),
    )
    ended = trade.closed or trade.sold_quantity == trade.quantity
    result = _result(trade, planned, trade.costs_total) if ended and trade.costs_total is not None else None
    status = TradeStatus.SELLING
    if ended:
        status = TradeStatus.FINISHED if result else TradeStatus.COSTS_MISSING
    return TradeOut(
        id=trade.id,
        product_id=trade.product_id,
        product_name=product_name,
        direction=TradeDirection(trade.direction),
        purchased_on=trade.purchased_on,
        quantity=trade.quantity,
        unit_cost=trade.unit_cost,
        exchange_rate=trade.exchange_rate,
        sold_quantity=trade.sold_quantity,
        sales_total=trade.sales_total,
        costs_total=trade.costs_total,
        closed=trade.closed,
        note=trade.note,
        created_at=trade.created_at,
        plan=planned,
        status=status,
        balance=_sales_yen(trade) - _purchase_yen(trade) - (trade.costs_total or 0),
        result=result,
    )


def _gap(actual: int, planned: int) -> float | None:
    return actual / planned - 1 if planned > 0 else None


def _by_verdict(verdict: BuyVerdict, trades: list[tuple[TradeOut, TradeResult]]) -> VerdictResult:
    results = [result for trade, result in trades if trade.plan.verdict == verdict]
    return VerdictResult(
        verdict=verdict,
        trades=len(results),
        profitable=sum(result.profit > 0 for result in results),
        planned_profit=sum(result.planned_profit for result in results),
        profit=sum(result.profit for result in results),
    )


def summarize(trades: Iterable[TradeOut]) -> TradeSummary:
    """金額の大きい仕入れほど重く数える。途中のものと費用が未入力のものは、損益に混ぜない。"""
    items = list(trades)
    selling = [trade for trade in items if trade.status == TradeStatus.SELLING]
    finished = [(trade, trade.result) for trade in items if trade.result]
    bought = sum(trade.quantity for trade, _ in finished)
    return TradeSummary(
        finished=len(finished),
        selling=len(selling),
        costs_missing=len(items) - len(selling) - len(finished),
        profit=sum(result.profit for _, result in finished),
        planned_profit=sum(result.planned_profit for _, result in finished),
        unrecovered=sum(max(0, -trade.balance) for trade in selling),
        purchase_price_gap=_gap(
            sum(_purchase_yen(trade) for trade, _ in finished),
            sum(trade.plan.purchase_price * trade.quantity for trade, _ in finished),
        ),
        sell_price_gap=_gap(
            sum(_sales_yen(trade) for trade, _ in finished),
            sum(trade.plan.sell_price * trade.sold_quantity for trade, _ in finished),
        ),
        costs_gap=_gap(
            sum(trade.costs_total or 0 for trade, _ in finished),
            sum(trade.plan.costs * trade.quantity for trade, _ in finished),
        ),
        unsold_rate=1 - sum(trade.sold_quantity for trade, _ in finished) / bought if bought else None,
        by_verdict=[_by_verdict(verdict, finished) for verdict in BuyVerdict],
    )
