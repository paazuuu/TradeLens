"""季節性の共通計算。ピーク月・残日数・季節成分を 1 か所で定義する。"""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Literal

from .schemas import Season

# 季節ピークの代表月（日本市場基準の暫定値）。通年商品は持たない。
PEAK_MONTH: dict[Season, int] = {Season.SPRING: 4, Season.SUMMER: 7, Season.AUTUMN: 10, Season.WINTER: 12}

Urgency = Literal["hot", "soon", "watch", "later"]


def days_until_peak(now: datetime, season: Season) -> int | None:
    """次のピーク（ピーク月の 15 日）までの日数。通年商品は None。"""
    month = PEAK_MONTH.get(season)
    if month is None:
        return None
    today = now.astimezone(UTC).date()
    peak = today.replace(month=month, day=15)
    if peak < today:
        peak = peak.replace(year=today.year + 1)
    return (peak - today).days


def recommended_buy_month(season: Season) -> int:
    """仕入れ開始の目安（ピークの約 2 か月前）。"""
    return (PEAK_MONTH[season] - 3) % 12 + 1


def urgency(days: int) -> Urgency:
    if days <= 30:
        return "hot"
    if days <= 60:
        return "soon"
    if days <= 90:
        return "watch"
    return "later"


def component(month: int, season: Season) -> float:
    """月の季節成分。ピーク月で +1、正反対の月で -1、通年商品は常に 0。"""
    peak = PEAK_MONTH.get(season)
    if peak is None:
        return 0.0
    gap = abs(month - peak)
    return (3 - min(gap, 12 - gap)) / 3
