"""実績の記録。仕入れを登録し、売れたら数量と金額を書き足していく。"""

from __future__ import annotations

from datetime import UTC, datetime

from fastapi import APIRouter, HTTPException
from sqlalchemy import select

from .. import repository, trade_results
from ..models import Product, Trade
from ..schemas import TradeCreate, TradeInput, TradeOut, TradeReport
from .deps import CurrentUser, DbSession, UserAssumptions

router = APIRouter(prefix="/trades", tags=["trades"])


@router.get("")
def list_trades(user: CurrentUser, assumptions: UserAssumptions, session: DbSession) -> TradeReport:
    rows = session.execute(
        select(Trade, Product.name)
        .join(Product, Product.id == Trade.product_id)
        .where(Trade.user_id == user.id)
        .order_by(Trade.purchased_on.desc(), Trade.id.desc())
    )
    trades = [trade_results.describe(trade, name) for trade, name in rows]
    return TradeReport(trades=trades, summary=trade_results.summarize(trades), exchange_rate=assumptions.fx)


@router.post("", status_code=201)
def add_trade(req: TradeCreate, user: CurrentUser, assumptions: UserAssumptions, session: DbSession) -> TradeOut:
    entry = repository.load_entry(session, req.product_id, assumptions.exchange_rate)
    if entry is None:
        raise HTTPException(status_code=404, detail="product not found")
    planned = trade_results.plan(entry, req.direction, assumptions.costs, datetime.now(UTC))
    trade = Trade(
        user_id=user.id,
        planned_sell_price=planned.sell_price,
        planned_purchase_price=planned.purchase_price,
        planned_costs=planned.costs,
        planned_score=planned.score,
        planned_verdict=planned.verdict.value,
        **req.model_dump(exclude={"direction"}),
        direction=req.direction.value,
    )
    session.add(trade)
    session.commit()
    return trade_results.describe(trade, entry.name)


def _own_trade(trade_id: int, user: CurrentUser, session: DbSession) -> Trade:
    trade = session.get(Trade, trade_id)
    if trade is None or trade.user_id != user.id:
        raise HTTPException(status_code=404, detail="trade not found")
    return trade


@router.put("/{trade_id}")
def update_trade(trade_id: int, req: TradeInput, user: CurrentUser, session: DbSession) -> TradeOut:
    """商品と向きは変えられない。予測が別のものになるため、削除して記録し直す。"""
    trade = _own_trade(trade_id, user, session)
    for name, value in req.model_dump().items():
        setattr(trade, name, value)
    session.commit()
    product = session.get_one(Product, trade.product_id)
    return trade_results.describe(trade, product.name)


@router.delete("/{trade_id}", status_code=204)
def delete_trade(trade_id: int, user: CurrentUser, session: DbSession) -> None:
    session.delete(_own_trade(trade_id, user, session))
    session.commit()
