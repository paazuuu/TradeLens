"""データ取得層。DataSource を満たすアダプタを登録し、名前を指定して取り込む。

正規 API・許可されたデータ提供手段・データインポートを前提とする（原則: セクション 9）。
新しいデータ源は http_source.py を参考に 1 ファイル追加し、_SOURCES へ登録する。
"""

from __future__ import annotations

from collections.abc import Callable

from sqlalchemy.orm import Session

from ..ingest import import_products
from ..schemas import IngestResponse
from .base import DataSource, DataSourceError
from .http_source import HttpDataSource
from .mock_source import MockDataSource

__all__ = ["DataSourceError", "available_sources", "run_ingestion"]

_SOURCES: dict[str, Callable[[], DataSource]] = {"mock": MockDataSource, "http": HttpDataSource}


def available_sources() -> list[str]:
    return sorted(_SOURCES)


def run_ingestion(session: Session, source_name: str, query: str, limit: int) -> IngestResponse:
    """取得して取り込む。未登録の名前は KeyError、取得の失敗は DataSourceError。"""
    source = _SOURCES[source_name]()
    return import_products(session, source.fetch(query, limit), source=source.name)
