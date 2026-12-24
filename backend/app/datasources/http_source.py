"""JSON を返す HTTP API からの取得。

環境変数:
  DATA_SOURCE_URL      取得先（必須）
  DATA_SOURCE_API_KEY  任意。Authorization: Bearer として送る
  DATA_SOURCE_NAME     任意。商品に残す取得元の名前（既定 "http"）

応答は ProductImport と同じ形の配列、または {"items": [...]} を想定する。形が違う API に
つなぐときは to_product を書き換える。
"""

from __future__ import annotations

import logging
import os
from typing import Any

import httpx
from pydantic import ValidationError

from ..catalog import DEMO_SOURCE
from ..schemas import ProductImport
from .base import DataSourceError

logger = logging.getLogger("tradelens.datasource.http")


def to_product(record: dict[str, Any]) -> ProductImport:
    """外部の 1 件を ProductImport へ変換する。接続先に合わせて書き換える箇所。"""
    japan = {"market": "JP", **record["japan"]}
    china = {"market": "CN", **record["china"]}
    return ProductImport.model_validate({**record, "japan": japan, "china": china})


class HttpDataSource:
    def __init__(self) -> None:
        self.url = os.getenv("DATA_SOURCE_URL", "").strip()
        self.api_key = os.getenv("DATA_SOURCE_API_KEY", "").strip()
        self.name = os.getenv("DATA_SOURCE_NAME", "").strip() or "http"
        if self.name == DEMO_SOURCE:
            raise DataSourceError(f"DATA_SOURCE_NAME must not be {DEMO_SOURCE!r}; it marks demo data")

    def fetch(self, query: str, limit: int) -> list[ProductImport]:
        if not self.url:
            raise DataSourceError("DATA_SOURCE_URL is not set")
        headers = {"Authorization": f"Bearer {self.api_key}"} if self.api_key else {}
        try:
            response = httpx.get(self.url, params={"q": query, "limit": limit}, headers=headers, timeout=15.0)
            response.raise_for_status()
            payload = response.json()
        except (httpx.HTTPError, ValueError) as error:
            raise DataSourceError(f"could not fetch from the data source: {type(error).__name__}") from error

        records = payload.get("items") if isinstance(payload, dict) else payload
        if not isinstance(records, list):
            raise DataSourceError("the data source returned an unexpected shape")

        products = []
        for record in records[:limit]:
            try:
                products.append(to_product(record))
            except (KeyError, TypeError, ValidationError) as error:
                # 1 件の不備で全体を止めない。どの商品を落としたかは記録に残す。
                record_id = record.get("id") if isinstance(record, dict) else None
                logger.warning("skipped record id=%r: %s", record_id, error)
        return products
