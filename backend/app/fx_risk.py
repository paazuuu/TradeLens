"""為替が動いたときの利益。人民元の価格はそのままに、円への換算だけを変えて計算し直す。"""

from __future__ import annotations

from .catalog import CatalogEntry
from .economics import CostParams, derive_economics_for
from .schemas import FxScenario, TradeDirection

# 現在のレートからの変化。
_CHANGES = (-0.10, -0.05, 0.0, 0.05, 0.10)


def scenarios(entry: CatalogEntry, direction: TradeDirection, costs: CostParams, rate: float) -> list[FxScenario]:
    """人民元の価格がわからない商品では空。"""
    cny = entry.china.original_cny
    if cny is None:
        return []
    rows = []
    for change in _CHANGES:
        moved = rate * (1 + change)
        china = entry.china.model_copy(update={"price": round(cny * moved)})
        economics = derive_economics_for(entry.model_copy(update={"china": china}), direction, costs)
        rows.append(
            FxScenario(
                change_rate=change,
                exchange_rate=round(moved, 3),
                estimated_profit=economics.estimated_profit,
                margin_rate=economics.margin_rate,
            )
        )
    return rows


def break_even_rate(entry: CatalogEntry, direction: TradeDirection, costs: CostParams) -> float | None:
    """利益がちょうど 0 になる為替。どのレートでも黒字か赤字のままなら None。"""
    cny = entry.china.original_cny
    if cny is None:
        return None
    fixed = (
        costs.intl_shipping[entry.size_tier]
        + costs.domestic_shipping[entry.size_tier]
        + costs.packaging[entry.size_tier]
    )
    kept = 1 - costs.platform_fee_rate - costs.other_rate
    landed = 1 + costs.import_tax_rate
    if direction == TradeDirection.CN_TO_JP:
        rate = (entry.japan.price * kept - fixed) / (cny * landed)
    elif kept > 0:
        rate = (entry.japan.price * landed + fixed) / (cny * kept)
    else:
        return None
    return round(rate, 3) if rate > 0 else None
