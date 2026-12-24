"""データ源の共通インターフェース。"""

from __future__ import annotations

from typing import Protocol

from ..schemas import ProductImport


class DataSourceError(RuntimeError):
    """取得できなかったことを表す。「0 件だった」とは区別する。"""


class DataSource(Protocol):
    # 商品の source 列に残る取得元の名前。
    name: str

    def fetch(self, query: str, limit: int) -> list[ProductImport]:
        """条件に合う商品を返す。通信や応答の異常は DataSourceError を送出する。"""
        ...
