"""CSV からの商品取り込み。利用者が自分で調べた価格や、仕入先の見積もりを登録する。

1 行が 1 商品で、日本円と人民元の価格を持つ。1 行でも誤りがあれば何も取り込まず、直す場所を返す。
入力されていない値は推測で埋めない（競合数・レビュー数・一致度は「不明」のまま残す）。
"""

from __future__ import annotations

import csv
import hashlib
import io
import re
import unicodedata

from pydantic import ValidationError
from sqlalchemy.orm import Session

from .ingest import delete_demo_products, import_products
from .schemas import (
    CsvError,
    CsvErrorCode,
    CsvImportResult,
    CsvPreviewRow,
    MatchType,
    ProductImport,
    RiskLevel,
    Season,
    SizeTier,
)

SOURCE = "CSV"
MAX_BYTES = 500_000
MAX_ROWS = 1000
_MAX_ERRORS = 50
_PREVIEW_ROWS = 20

_REQUIRED = ("name", "brand", "category", "japan_price", "china_price")
# CSV の列 → ProductImport の項目。(市場, 項目) は japan / china の中の項目を表す。
_COLUMNS: dict[str, tuple[str, ...]] = {
    "id": ("id",),
    "name": ("name",),
    "brand": ("brand",),
    "category": ("category",),
    "sub_category": ("sub_category",),
    "model": ("model",),
    "size": ("size_tier",),
    "season": ("seasonality",),
    "risk": ("risk",),
    "match_type": ("match_type",),
    "japan_price": ("japan", "price"),
    "china_price": ("china", "price"),
    "japan_competitors": ("japan", "competitors"),
    "china_competitors": ("china", "competitors"),
    "japan_reviews": ("japan", "review_count"),
    "china_reviews": ("china", "review_count"),
    "japan_source": ("japan", "source"),
    "china_source": ("china", "source"),
    "japan_url": ("japan", "source_url"),
    "china_url": ("china", "source_url"),
}
_COLUMN_BY_FIELD = {path: column for column, path in _COLUMNS.items()}
# 決まった値だけを取る列。大文字・小文字の違いは吸収する。
_CHOICES = {
    column: {member.value.casefold(): member.value for member in options}
    for column, options in {"size": SizeTier, "season": Season, "risk": RiskLevel, "match_type": MatchType}.items()
}
_NUMERIC = {column for column in _COLUMNS if column.endswith(("_price", "_competitors", "_reviews"))}


def _number(text: str) -> str:
    """「￥1,280」「12.5元」のような表記から数字だけを取り出す。解釈できない文字は残して検証で落とす。"""
    cleaned = re.sub(r"[¥円元\s]", "", unicodedata.normalize("NFKC", text))
    # 小数点の代わりのカンマ（12,5）を 125 と読まないよう、3 桁区切りのときだけ取り除く。
    return cleaned.replace(",", "") if re.fullmatch(r"\d{1,3}(,\d{3})+(\.\d+)?", cleaned) else cleaned


def _generated_id(row: dict[str, str]) -> str:
    """ID の指定がない商品の識別子。同じ商品を取り込み直すと上書きになるよう、内容から決める。"""
    key = "\x1f".join(row.get(column, "").casefold() for column in ("name", "brand", "category", "model"))
    return f"csv-{hashlib.sha256(key.encode()).hexdigest()[:16]}"


def _to_product(row: dict[str, str]) -> ProductImport:
    record: dict = {"japan": {"market": "JP", "currency": "JPY"}, "china": {"market": "CN", "currency": "CNY"}}
    for column, text in row.items():
        if text == "":
            continue
        *parents, field = _COLUMNS[column]
        target = record[parents[0]] if parents else record
        if column in _NUMERIC:
            text = _number(text)
        elif column in _CHOICES:
            text = _CHOICES[column].get(text.casefold(), text)
        target[field] = text
    record.setdefault("id", _generated_id(row))
    record.setdefault("sub_category", record.get("category", ""))
    return ProductImport.model_validate(record)


def _row_errors(line: int, error: ValidationError) -> list[CsvError]:
    found = []
    for item in error.errors():
        path = tuple(str(part) for part in item["loc"])
        code = CsvErrorCode.MISSING_VALUE if item["type"] == "missing" else CsvErrorCode.INVALID_VALUE
        found.append(CsvError(line=line, column=_COLUMN_BY_FIELD.get(path), code=code))
    return found


def parse(content: bytes) -> tuple[list[tuple[int, ProductImport]], list[CsvError]]:
    """(行番号, 商品) の一覧と、見つかった誤りを返す。"""
    if len(content) > MAX_BYTES:
        return [], [CsvError(code=CsvErrorCode.TOO_LARGE)]
    try:
        text = content.decode("utf-8-sig")
    except UnicodeDecodeError:
        # Shift_JIS と GBK は取り違えても文字化けしたまま読めてしまうため、推測しない。
        return [], [CsvError(code=CsvErrorCode.NOT_UTF8)]

    reader = csv.reader(io.StringIO(text, newline=""), strict=True)
    try:
        header = [name.strip().lower() for name in next(reader, [])]
        errors = [
            *(CsvError(line=1, column=c, code=CsvErrorCode.MISSING_COLUMN) for c in _REQUIRED if c not in header),
            *(CsvError(line=1, column=c, code=CsvErrorCode.UNKNOWN_COLUMN) for c in header if c not in _COLUMNS),
        ]
        if len(set(header)) != len(header):
            errors.append(CsvError(line=1, code=CsvErrorCode.DUPLICATE_COLUMN))
        if errors:
            return [], errors

        products: list[tuple[int, ProductImport]] = []
        seen: set[str] = set()
        while (cells := next(reader, None)) is not None:
            line = reader.line_num
            values = [cell.strip() for cell in cells]
            if not any(values):
                continue
            if len(products) >= MAX_ROWS:
                return [], [CsvError(line=line, code=CsvErrorCode.TOO_MANY_ROWS)]
            if len(values) > len(header):
                errors.append(CsvError(line=line, code=CsvErrorCode.EXTRA_CELLS))
                continue
            try:
                product = _to_product(dict(zip(header, values, strict=False)))
            except ValidationError as error:
                errors.extend(_row_errors(line, error))
                continue
            if product.id in seen:
                errors.append(CsvError(line=line, code=CsvErrorCode.DUPLICATE_PRODUCT))
            seen.add(product.id)
            products.append((line, product))
    except csv.Error:
        return [], [CsvError(line=reader.line_num, code=CsvErrorCode.MALFORMED)]
    if not products and not errors:
        errors.append(CsvError(code=CsvErrorCode.EMPTY))
    return products, errors


def run(session: Session, content: bytes, *, dry_run: bool, remove_demo: bool) -> CsvImportResult:
    products, errors = parse(content)
    result = CsvImportResult(
        valid_rows=len(products),
        imported=0,
        demo_removed=0,
        error_count=len(errors),
        errors=errors[:_MAX_ERRORS],
        preview=[
            CsvPreviewRow(
                line=line,
                name=product.name,
                category=product.category,
                japan_price=product.japan.price,
                china_price=product.china.price,
            )
            for line, product in products[:_PREVIEW_ROWS]
        ],
    )
    if errors or dry_run:
        return result
    result.imported = import_products(session, [product for _, product in products], source=SOURCE).imported
    if remove_demo:
        # 取り込みの後に消す。先に消すと、取り込みに失敗したとき商品が 1 件も残らない。
        result.demo_removed = delete_demo_products(session)
    return result
