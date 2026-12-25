"""デモ専用の合成データ。

架空カタログの商品に、画面の動きを確認できるだけの価格履歴とレビュー評価を与える。
ここで作る値は実績ではないため、実データ源から取り込んだ商品には決して使わない。
"""

from __future__ import annotations

import hashlib
from datetime import UTC, datetime

from . import seasonality
from .catalog import CatalogEntry
from .forecast import month_index
from .models import PriceHistory
from .schemas import (
    MarketSnapshot,
    ReviewAnalysis,
    ReviewAspect,
    RiskLevel,
    TradeDirection,
)

HISTORY_MONTHS = 12

_ASPECTS = ("quality", "price", "delivery", "durability", "design", "usability")
_RISK_ADJUST = {RiskLevel.LOW: 10, RiskLevel.MEDIUM: 0, RiskLevel.HIGH: -12}


def _noise(key: str) -> float:
    """キーから決まる [-1, 1) の値。実行ごとに変わらない。"""
    return int.from_bytes(hashlib.sha256(key.encode()).digest()[:4]) / 2**31 - 1


def _clamp(low: int, high: int, value: float) -> int:
    return max(low, min(high, round(value)))


def price_history(entry: CatalogEntry, market: str, now: datetime) -> list[PriceHistory]:
    """過去 12 か月の合成履歴。最新月は現在値に一致する。"""
    snap: MarketSnapshot = entry.japan if market == "JP" else entry.china
    demand_now = snap.demand_index or 0
    latest = month_index(now.year, now.month)
    season_now = seasonality.component(now.month, entry.seasonality)
    # 商品ごとに上昇・横ばい・下落が混ざるよう、月あたり -1.0〜+1.5% の傾きを割り当てる。
    trend = 0.0025 + _noise(f"{entry.id}:trend") * 0.0125

    rows = []
    is_cny = snap.original_cny is not None
    for index in range(latest - HISTORY_MONTHS + 1, latest + 1):
        age = latest - index
        season = seasonality.component(index % 12 + 1, entry.seasonality) - season_now
        wobble = _noise(f"{entry.id}:{market}:{age}") if age else 0.0
        factor = 1 - trend * age + season * 0.05 + wobble * 0.02
        rows.append(
            PriceHistory(
                product_id=entry.id,
                market=market,
                price=max(1, round(snap.price * factor)),
                original_price=round(snap.original_cny * factor, 2) if is_cny else round(snap.price * factor),
                currency="CNY" if is_cny else "JPY",
                demand_index=_clamp(0, 100, demand_now + season * 10 + wobble * 3),
                source=entry.source,
                recorded_at=datetime(index // 12, index % 12 + 1, 1, tzinfo=UTC),
            )
        )
    return rows


def review_analysis(entry: CatalogEntry, direction: TradeDirection) -> ReviewAnalysis:
    """レビュー分析カードの見本データ。"""
    market = entry.japan if direction == TradeDirection.CN_TO_JP else entry.china
    base = 55 + ((market.demand_index or 50) - 60) * 0.4 + _RISK_ADJUST[entry.risk]
    overall = _clamp(30, 95, base + _noise(f"{entry.id}:review") * 6)
    positive = round(overall * 0.9)
    negative = round((100 - overall) * 0.7)
    sample_size = (entry.japan.review_count or 0) + (entry.china.review_count or 0)

    weights = {aspect: 1.1 + _noise(f"{entry.id}:mentions:{aspect}") * 0.5 for aspect in _ASPECTS}
    total = sum(weights.values())
    return ReviewAnalysis(
        product_id=entry.id,
        overall=overall,
        positive=positive,
        neutral=100 - positive - negative,
        negative=negative,
        sample_size=sample_size,
        aspects=[
            ReviewAspect(
                aspect=aspect,
                sentiment=_clamp(20, 98, overall + _noise(f"{entry.id}:sentiment:{aspect}") * 12),
                mentions=round(sample_size * weights[aspect] / total),
            )
            for aspect in _ASPECTS
        ],
    )
