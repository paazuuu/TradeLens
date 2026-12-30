"""Watchlist の再評価とアラート生成（STEP 17-18）。

ユーザー本人の計算条件で評価し、同じ内容を繰り返し通知しない:
  - 商機: 未読があれば出さない。既読後は、前回通知したスコアを上回ったときだけ出す。
  - 季節: 1 つのピークにつき 1 回だけ出す。
"""

from __future__ import annotations

from collections import defaultdict
from datetime import UTC, datetime, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from . import repository, seasonality
from .catalog import CatalogEntry
from .config import config
from .models import Alert, User, Watchlist
from .research import Evaluated, evaluate_all
from .schemas import MonitoringResult

# ピークは年 1 回なので、これより新しい季節アラートは同じピークへのもの。
_SAME_PEAK_WINDOW = timedelta(days=180)


def _aware(moment: datetime) -> datetime:
    """SQLite は UTC をタイムゾーンなしで返すため補う。"""
    return moment if moment.tzinfo else moment.replace(tzinfo=UTC)


def _opportunity_alert(item: Evaluated, last: Alert | None) -> dict | None:
    previous = (last.payload or {}).get("score") if last else None
    if last is not None and (last.read_at is None or (previous is not None and item.best.score <= previous)):
        return None
    return {
        "score": item.best.score,
        "previousScore": previous,
        "direction": item.best.direction.value,
        "estimatedProfit": item.best.economics.estimated_profit,
    }


def _season_alert(entry: CatalogEntry, last: Alert | None, now: datetime) -> dict | None:
    days = seasonality.days_until_peak(now, entry.seasonality)
    if days is None or days > config.season_alert_days:
        return None
    if last is not None and now - _aware(last.created_at) < _SAME_PEAK_WINDOW:
        return None
    return {"daysToPeak": days, "recommendedBuyMonth": seasonality.recommended_buy_month(entry.seasonality)}


def run_monitoring(session: Session, now: datetime | None = None) -> MonitoringResult:
    now = now or datetime.now(UTC)
    watched: dict[str, list[Watchlist]] = defaultdict(list)
    for row in session.scalars(select(Watchlist).where(Watchlist.user_id.is_not(None))):
        watched[row.user_id].append(row)

    created = 0
    for user_id, rows in watched.items():
        assumptions = repository.load_assumptions(session, session.get(User, user_id))
        product_ids = {row.value for row in rows if row.kind == "product"}
        categories = {row.value.casefold() for row in rows if row.kind == "category"}
        items = [
            item
            for item in evaluate_all(
                repository.load_catalog(session, assumptions.exchange_rate), assumptions.costs, now
            )
            if item.entry.id in product_ids or item.entry.category.casefold() in categories
        ]

        latest: dict[tuple[str | None, str], Alert] = {}
        for alert in session.scalars(
            select(Alert).where(Alert.user_id == user_id).order_by(Alert.created_at, Alert.id)
        ):
            latest[(alert.product_id, alert.kind)] = alert

        for item in items:
            product_id = item.entry.id
            worthwhile = (
                item.best.score >= assumptions.min_score
                and item.best.economics.margin_rate * 100 >= assumptions.min_margin
            )
            payloads = {
                "opportunity": _opportunity_alert(item, latest.get((product_id, "opportunity")))
                if worthwhile
                else None,
                "season": _season_alert(item.entry, latest.get((product_id, "season")), now),
            }
            for kind, payload in payloads.items():
                if payload is not None:
                    session.add(
                        Alert(user_id=user_id, product_id=product_id, kind=kind, payload=payload, created_at=now)
                    )
                    created += 1

    session.commit()
    return MonitoringResult(watched_users=len(watched), alerts_created=created)
