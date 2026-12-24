"""ログインユーザーの作業領域。Watchlist・アラート・計算条件。"""

from __future__ import annotations

from datetime import UTC, datetime

from fastapi import APIRouter, HTTPException
from sqlalchemy import select

from .. import repository
from ..models import Alert, Product, Watchlist
from ..schemas import AlertOut, SettingsOut, UserSettingsIn, WatchlistCreate, WatchlistItemOut
from .deps import CurrentUser, DbSession

router = APIRouter(tags=["workspace"])


@router.get("/watchlists")
def list_watchlists(user: CurrentUser, session: DbSession) -> list[WatchlistItemOut]:
    rows = session.execute(
        select(Watchlist, Product.name)
        .outerjoin(Product, (Watchlist.kind == "product") & (Product.id == Watchlist.value))
        .where(Watchlist.user_id == user.id)
        .order_by(Watchlist.id)
    )
    return [
        WatchlistItemOut(id=row.id, kind=row.kind, value=row.value, label=product_name or row.value)
        for row, product_name in rows
    ]


@router.post("/watchlists", status_code=201)
def add_watchlist(req: WatchlistCreate, user: CurrentUser, session: DbSession) -> WatchlistItemOut:
    value = req.value.strip()
    if not value:
        raise HTTPException(status_code=422, detail="value must not be blank")
    label = value
    if req.kind == "product":
        product = session.get(Product, value)
        if product is None:
            raise HTTPException(status_code=404, detail="product not found")
        label = product.name

    row = session.scalar(
        select(Watchlist).where(Watchlist.user_id == user.id, Watchlist.kind == req.kind, Watchlist.value == value)
    )
    if row is None:
        row = Watchlist(user_id=user.id, kind=req.kind, value=value)
        session.add(row)
        session.commit()
    return WatchlistItemOut(id=row.id, kind=req.kind, value=value, label=label)


@router.delete("/watchlists/{item_id}", status_code=204)
def delete_watchlist(item_id: int, user: CurrentUser, session: DbSession) -> None:
    row = session.get(Watchlist, item_id)
    if row is None or row.user_id != user.id:
        raise HTTPException(status_code=404, detail="watchlist item not found")
    session.delete(row)
    session.commit()


@router.get("/alerts")
def list_alerts(user: CurrentUser, session: DbSession) -> list[AlertOut]:
    rows = session.execute(
        select(Alert, Product.name)
        .join(Product, Product.id == Alert.product_id)
        .where(Alert.user_id == user.id)
        .order_by(Alert.created_at.desc(), Alert.id.desc())
        .limit(200)
    )
    return [
        AlertOut.model_validate(
            {
                **(alert.payload or {}),
                "id": alert.id,
                "kind": alert.kind,
                "product_id": alert.product_id,
                "product_name": name,
                "created_at": alert.created_at,
                "read_at": alert.read_at,
            }
        )
        for alert, name in rows
    ]


@router.post("/alerts/{alert_id}/read", status_code=204)
def mark_alert_read(alert_id: int, user: CurrentUser, session: DbSession) -> None:
    alert = session.get(Alert, alert_id)
    if alert is None or alert.user_id != user.id:
        raise HTTPException(status_code=404, detail="alert not found")
    if alert.read_at is None:
        alert.read_at = datetime.now(UTC)
        session.commit()


@router.get("/settings")
def get_settings(user: CurrentUser, session: DbSession) -> SettingsOut:
    return repository.describe_settings(session, user)


@router.put("/settings")
def update_settings(req: UserSettingsIn, user: CurrentUser, session: DbSession) -> SettingsOut:
    repository.save_settings(session, user, req)
    return repository.describe_settings(session, user)
