"""Product Discovery Agent（STEP 8）。商品タイプから、調査対象になりうる商品候補を挙げる。

候補は調査の出発点で、実在や販売状況を保証しない。価格・在庫は取り込み層の責務なので含めない。
"""

from __future__ import annotations

from pydantic import BaseModel

from ..catalog import PRODUCT_CATALOG
from . import llm
from .schemas import ProductCandidate, Source

_SYSTEM_PROMPT = """日本と中国の間で商品を売買する事業者のために、指定された商品タイプの代表的な候補を挙げてください。

ブランド品と、ノーブランド・OEM 品の両方を含めます。確実に知っている商品だけに型番を付け、
あいまいな場合は型番を空にしてください。価格・在庫・URL は書かないでください。"""


class _Candidates(BaseModel):
    candidates: list[ProductCandidate]


def _rule_based(query: str, limit: int) -> list[ProductCandidate]:
    # カタログ内の一致（サブカテゴリー名を含む）から候補を作る。
    matched = [e for e in PRODUCT_CATALOG if query in e.sub_category or query in e.name]
    candidates: list[ProductCandidate] = []
    for entry in matched[:limit]:
        candidates.append(
            ProductCandidate(
                name=entry.name,
                brand=entry.brand,
                brand_type="oem" if entry.brand == "OEM" else "brand",
                model=entry.model,
                note=entry.sub_category,
            )
        )
    return candidates


def discover_products(query: str, limit: int, *, use_ai: bool) -> tuple[list[ProductCandidate], Source]:
    """候補と生成元を返す。Claude が使えなければ、登録済みカタログの一致分だけを返す。"""
    query = query.strip()
    if use_ai:
        try:
            output = llm.generate(_Candidates, system=_SYSTEM_PROMPT, prompt=f"商品タイプ: {query}\n候補数: {limit}")
            return output.candidates[:limit], "ai"
        except llm.LlmUnavailable:
            pass
    return _rule_based(query, limit), "rule"
