"""Category Agent（STEP 7）。カテゴリーをサブカテゴリー・商品タイプへ分解する。

use_ai=True なら Claude で分解し、使えなければ固定の分解表へ切り替える。
既知カテゴリー（キャンプ用品）は docs/development_plan.md セクション 5 の階層に対応。
"""

from __future__ import annotations

from functools import lru_cache

from pydantic import BaseModel, Field

from ..catalog import PRODUCT_CATALOG
from . import llm
from .schemas import CategoryTree, SubCategory

# ルールベースの分解表（既知カテゴリー）。セクション 5 のツリーに対応。
_RULE_TREES: dict[str, list[SubCategory]] = {
    "キャンプ用品": [
        SubCategory(name="テント", product_types=["ソロテント", "2人用テント", "ファミリーテント", "ワンタッチテント"]),
        SubCategory(name="調理器具", product_types=["クッカー", "バーナー", "ケトル", "ホットサンドメーカー"]),
        SubCategory(name="椅子・テーブル", product_types=["ローチェア", "折りたたみチェア", "キャンプテーブル"]),
        SubCategory(name="ランタン", product_types=["LEDランタン", "USBランタン", "ガスランタン"]),
        SubCategory(name="寝具", product_types=["シュラフ", "マット", "枕"]),
    ],
}

_SYSTEM_PROMPT = """日本と中国の間で商品を売買する事業者のために、大カテゴリーを調査単位へ分解してください。

サブカテゴリーは 4〜8 個、それぞれの商品タイプは 3〜6 個を目安にします。商品タイプは、日本と中国の
通販サイトで検索して同種の商品が並ぶ粒度（例:「LEDランタン」）にし、ブランド名や型番は含めません。
名称は日本語で書いてください。"""


class _SubCategory(BaseModel):
    name: str
    product_types: list[str] = Field(description="検索語として使える商品タイプ名")


class _Decomposition(BaseModel):
    sub_categories: list[_SubCategory]


def _rule_based(category: str) -> CategoryTree:
    sub_categories = _RULE_TREES.get(category)
    if sub_categories is None:
        # 未知カテゴリー: カタログ内の一致サブカテゴリーから推定、無ければ汎用 1 段。
        matched = sorted({e.sub_category for e in PRODUCT_CATALOG if e.category == category})
        if matched:
            sub_categories = [SubCategory(name=category, product_types=matched)]
        else:
            sub_categories = [SubCategory(name=category, product_types=[f"{category} 一般"])]
    return CategoryTree(category=category, sub_categories=sub_categories, source="rule")


@lru_cache(maxsize=256)
def _decompose_with_ai(category: str) -> tuple[SubCategory, ...]:
    """同じカテゴリーの再実行で料金と待ち時間がかからないよう、成功した結果を保持する。"""
    output = llm.generate(_Decomposition, system=_SYSTEM_PROMPT, prompt=f"大カテゴリー: {category}")
    subs = tuple(
        SubCategory(name=sub.name, product_types=sub.product_types)
        for sub in output.sub_categories
        if sub.product_types
    )
    if not subs:
        raise llm.LlmUnavailable("empty decomposition")
    return subs


def decompose_category(category: str, *, use_ai: bool) -> CategoryTree:
    category = category.strip()
    if use_ai:
        try:
            return CategoryTree(category=category, sub_categories=list(_decompose_with_ai(category)), source="ai")
        except llm.LlmUnavailable:
            pass
    return _rule_based(category)
