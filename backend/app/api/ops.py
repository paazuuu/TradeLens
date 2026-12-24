"""運用 API。取り込み・為替・監視。すべて OPS_TOKEN が必要。"""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Body, Depends, HTTPException

from .. import datasources, ingest, monitoring
from ..catalog import DEMO_SOURCE
from ..schemas import ExchangeRateInput, FetchRequest, IngestResponse, MonitoringResult, ProductImport
from .deps import DbSession, require_operator

router = APIRouter(tags=["ops"], dependencies=[Depends(require_operator)])


@router.post("/ingest/products")
def ingest_products(
    items: Annotated[list[ProductImport], Body(max_length=1000)], session: DbSession, source: str = "import"
) -> IngestResponse:
    if source == DEMO_SOURCE:
        raise HTTPException(status_code=422, detail="this source name is reserved for demo data")
    return ingest.import_products(session, items, source=source)


@router.get("/ingest/sources")
def list_sources() -> list[str]:
    return datasources.available_sources()


@router.post("/ingest/fetch")
def ingest_fetch(req: FetchRequest, session: DbSession) -> IngestResponse:
    try:
        return datasources.run_ingestion(session, req.source_name, req.query, req.limit)
    except KeyError:
        raise HTTPException(status_code=404, detail="unknown data source") from None
    except datasources.DataSourceError as error:
        raise HTTPException(status_code=502, detail=str(error)) from error


@router.post("/exchange-rates", status_code=204)
def post_exchange_rate(req: ExchangeRateInput, session: DbSession) -> None:
    ingest.record_exchange_rate(session, req.rate)


@router.post("/monitoring/run")
def run_monitoring(session: DbSession) -> MonitoringResult:
    return monitoring.run_monitoring(session)
