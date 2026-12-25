"""運用 API。取り込み・為替・監視。すべて OPS_TOKEN が必要。"""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Body, Depends, HTTPException, Request

from .. import csv_import, datasources, exchange_rates, ingest, monitoring
from ..catalog import DEMO_SOURCE
from ..schemas import (
    CsvImportResult,
    ExchangeRateInfo,
    ExchangeRateInput,
    FetchRequest,
    IngestResponse,
    MonitoringResult,
    ProductImport,
)
from .deps import DbSession, require_operator

router = APIRouter(tags=["ops"], dependencies=[Depends(require_operator)])


@router.post("/ingest/products")
def ingest_products(
    items: Annotated[list[ProductImport], Body(max_length=1000)], session: DbSession, source: str = "import"
) -> IngestResponse:
    if source == DEMO_SOURCE:
        raise HTTPException(status_code=422, detail="this source name is reserved for demo data")
    return ingest.import_products(session, items, source=source)


async def _csv_body(request: Request) -> bytes:
    """上限を超えた時点で読むのをやめる。"""
    content = bytearray()
    async for chunk in request.stream():
        content += chunk
        if len(content) > csv_import.MAX_BYTES:
            break
    return bytes(content)


@router.post("/ingest/csv", openapi_extra={"requestBody": {"content": {"text/csv": {}}, "required": True}})
def ingest_csv(
    content: Annotated[bytes, Depends(_csv_body)], session: DbSession, dry_run: bool = False, remove_demo: bool = False
) -> CsvImportResult:
    """CSV を検証し、誤りがなければ取り込む。dry_run では検証だけを行う。"""
    return csv_import.run(session, content, dry_run=dry_run, remove_demo=remove_demo)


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


@router.post("/exchange-rates/refresh")
def refresh_exchange_rate(session: DbSession) -> ExchangeRateInfo:
    """参考レートを今すぐ取得する。以前に手動で登録したレートも置き換わる。"""
    try:
        return exchange_rates.refresh(session)
    except exchange_rates.ExchangeRateError as error:
        raise HTTPException(status_code=502, detail=str(error)) from error


@router.post("/monitoring/run")
def run_monitoring(session: DbSession) -> MonitoringResult:
    return monitoring.run_monitoring(session)
