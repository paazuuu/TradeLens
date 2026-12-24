"""AI エージェントの入出力（STEP 7-8）。source は生成元で、"ai" = Claude、"rule" = 固定ルール。"""

from __future__ import annotations

from typing import Literal

from pydantic import Field

from ..schemas import CamelModel

Source = Literal["ai", "rule"]


class SubCategory(CamelModel):
    name: str
    product_types: list[str]


class CategoryTree(CamelModel):
    category: str
    sub_categories: list[SubCategory]
    source: Source


class DecomposeRequest(CamelModel):
    category: str = Field(min_length=1, max_length=100)


class ProductCandidate(CamelModel):
    name: str
    brand: str
    # ブランド品か、ノーブランド・OEM か（セクション 6）。
    brand_type: Literal["brand", "oem"]
    model: str | None = None
    note: str | None = None


class DiscoveryRequest(CamelModel):
    query: str = Field(min_length=1, max_length=100)
    limit: int = Field(default=8, ge=1, le=30)


class DiscoveryResponse(CamelModel):
    query: str
    candidates: list[ProductCandidate]
    source: Source
