"""フロントエンドが使う生成物を書き出す。API の型・応答・デモカタログを変えたら実行してコミットする。

  python scripts/export_frontend.py           # 生成
  python scripts/export_frontend.py --check   # 生成物が最新か確認（CI 用、書き込まない）

src/lib/api/openapi.json  API 定義。`npm run generate:api` が TypeScript の型へ変換する
src/data/demo.json        バックエンドなしで動くデモ用の応答一式。計算は API と同じ関数で行う
"""

from __future__ import annotations

import json
import sys
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from pydantic import BaseModel

BACKEND = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND))

from app import brands, demo, keywords, oem, research, similar  # noqa: E402
from app.agents.category_agent import decompose_category  # noqa: E402
from app.catalog import DEMO_EXCHANGE_RATE, PRODUCT_CATALOG  # noqa: E402
from app.economics import DEFAULT_COST_PARAMS as COSTS  # noqa: E402
from app.economics import SEASON_SOON_DAYS  # noqa: E402
from app.main import app  # noqa: E402
from app.repository import MarketHistory  # noqa: E402
from app.schemas import AlertOut, ExchangeRateInfo, TradeDirection  # noqa: E402

OPENAPI_PATH = BACKEND.parent / "src/lib/api/openapi.json"
DEMO_PATH = BACKEND.parent / "src/data/demo.json"


def _plain(value: Any) -> Any:
    if isinstance(value, BaseModel):
        return value.model_dump(mode="json", by_alias=True)
    if isinstance(value, list):
        return [_plain(item) for item in value]
    if isinstance(value, dict):
        return {key: _plain(item) for key, item in value.items()}
    return value


def _alerts(items: list[research.Evaluated], now: datetime) -> list[AlertOut]:
    """全商品を監視しているつもりのアラート見本。"""
    alerts = [
        {
            "kind": "opportunity",
            "product_id": item.entry.id,
            "product_name": item.entry.name,
            "direction": item.best.direction,
            "score": item.best.score,
            "estimated_profit": item.best.economics.estimated_profit,
        }
        for item in items
        if item.best.score >= research.PROMISING_SCORE
    ] + [
        {
            "kind": "season",
            "product_id": row.id,
            "product_name": row.name,
            "days_to_peak": row.days_to_peak,
            "recommended_buy_month": row.recommended_buy_month,
        }
        for row in research.seasonal(items, now)
        if row.days_to_peak <= SEASON_SOON_DAYS
    ]
    return [
        AlertOut.model_validate({**alert, "id": index, "created_at": now, "read_at": None})
        for index, alert in enumerate(alerts, start=1)
    ]


def build_demo(now: datetime) -> dict[str, Any]:
    entries = [entry.model_copy(update={"retrieved_at": now}) for entry in PRODUCT_CATALOG]
    items = research.evaluate_all(entries, COSTS, now)
    fx = ExchangeRateInfo(rate=DEMO_EXCHANGE_RATE, source="default", as_of=None)

    products = {}
    for item in items:
        entry, direction = item.entry, item.best.direction
        history = {market: MarketHistory(demo.price_history(entry, market, now)) for market in ("JP", "CN")}
        sell_side = history["JP" if direction == TradeDirection.CN_TO_JP else "CN"]
        products[entry.id] = {
            "detail": research.product_detail(entry, COSTS, fx, now),
            "history": research.price_history(entry.id, history["JP"], history["CN"], fx.rate),
            "forecast": research.product_forecast(entry, direction, sell_side),
            "oem": oem.analyze_oem(entry),
            "similar": similar.find_similar(entry, entries, COSTS),
            "reviews": demo.review_analysis(entry, direction),
        }

    return _plain(
        {
            "generatedAt": now.isoformat(),
            "opportunities": [item.opportunity for item in items],
            "products": products,
            "dashboard": research.dashboard(items, now),
            "markets": research.markets(items, fx),
            "keywords": keywords.keyword_gaps(entries),
            "seasonal": research.seasonal(items, now),
            "analytics": research.analytics(items),
            "brands": brands.brand_analysis(entries, COSTS),
            "alerts": _alerts(items, now),
            "categoryTrees": {
                name: decompose_category(name, use_ai=False) for name in sorted({entry.category for entry in entries})
            },
        }
    )


def _render(value: Any) -> str:
    return json.dumps(value, ensure_ascii=False, indent=2) + "\n"


def main() -> int:
    check = "--check" in sys.argv
    now = datetime.now(UTC).replace(hour=0, minute=0, second=0, microsecond=0)
    if check and DEMO_PATH.exists():
        # デモは生成日に依存するため、記録されている日付で作り直して比べる。
        now = datetime.fromisoformat(json.loads(DEMO_PATH.read_text(encoding="utf-8"))["generatedAt"])

    stale = []
    for path, content in ((OPENAPI_PATH, _render(app.openapi())), (DEMO_PATH, _render(build_demo(now)))):
        if check:
            if not path.exists() or path.read_text(encoding="utf-8") != content:
                stale.append(path.relative_to(BACKEND.parent))
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(content, encoding="utf-8")
            print(f"wrote {path.relative_to(BACKEND.parent)}")
    if stale:
        print(f"out of date: {', '.join(map(str, stale))}\nrun: python scripts/export_frontend.py", file=sys.stderr)
    return 1 if stale else 0


if __name__ == "__main__":
    sys.exit(main())
