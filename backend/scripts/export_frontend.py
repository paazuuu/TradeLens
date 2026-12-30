"""フロントエンドが使う生成物を書き出す。API の型・応答・デモカタログを変えたら実行してコミットする。

  python scripts/export_frontend.py           # 生成
  python scripts/export_frontend.py --check   # 生成物が最新か確認（CI 用、書き込まない）

src/lib/api/openapi.json  API 定義。`npm run generate:api` が TypeScript の型へ変換する
src/data/demo.json        バックエンドなしで動くデモ用の応答一式。計算は API と同じ関数で行う
"""

from __future__ import annotations

import json
import sys
from datetime import UTC, datetime, timedelta
from pathlib import Path
from typing import Any

from pydantic import BaseModel

BACKEND = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND))

from app import brands, demo, keywords, oem, research, similar, trade_results  # noqa: E402
from app.agents.category_agent import decompose_category  # noqa: E402
from app.catalog import DEMO_EXCHANGE_RATE, PRODUCT_CATALOG, CatalogEntry  # noqa: E402
from app.economics import DEFAULT_COST_PARAMS as COSTS  # noqa: E402
from app.economics import SEASON_SOON_DAYS  # noqa: E402
from app.main import app  # noqa: E402
from app.models import Trade  # noqa: E402
from app.repository import MarketHistory  # noqa: E402
from app.schemas import AlertOut, ExchangeRateInfo, TradeDirection, TradeReport  # noqa: E402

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


# 商品、向き、何日前に仕入れたか、仕入数、仕入単価、売れた数、売上、費用、販売終了。金額はすべて架空。
_DEMO_TRADES = (
    ("opp-001", TradeDirection.CN_TO_JP, 12, 30, 80.0, 8, 39_040, None, False),
    ("opp-005", TradeDirection.JP_TO_CN, 48, 6, 7_050.0, 6, 3_760.0, 19_800, False),
    ("opp-010", TradeDirection.CN_TO_JP, 75, 20, 75.0, 20, 71_600, 37_500, False),
    ("opp-001", TradeDirection.CN_TO_JP, 110, 20, 83.5, 20, 97_200, 44_800, False),
    ("opp-007", TradeDirection.CN_TO_JP, 140, 12, 47.5, 9, 26_100, 19_000, True),
)


def _trades(entries: list[CatalogEntry], fx: ExchangeRateInfo, now: datetime) -> TradeReport:
    by_id = {entry.id: entry for entry in entries}
    trades = []
    for index, row in enumerate(_DEMO_TRADES, start=1):
        product_id, direction, days_ago, quantity, unit_cost, sold, sales, costs_total, closed = row
        planned = trade_results.plan(by_id[product_id], direction, COSTS, now)
        trade = Trade(
            id=index,
            product_id=product_id,
            direction=direction.value,
            purchased_on=(now - timedelta(days=days_ago)).date(),
            quantity=quantity,
            unit_cost=unit_cost,
            exchange_rate=fx.rate,
            sold_quantity=sold,
            sales_total=sales,
            costs_total=costs_total,
            closed=closed,
            note="",
            created_at=now - timedelta(days=days_ago),
            planned_sell_price=planned.sell_price,
            planned_purchase_price=planned.purchase_price,
            planned_costs=planned.costs,
            planned_score=planned.score,
            planned_verdict=planned.verdict.value,
        )
        trades.append(trade_results.describe(trade, by_id[product_id].name))
    return TradeReport(trades=trades, summary=trade_results.summarize(trades), exchange_rate=fx)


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
            "trades": _trades(entries, fx, now),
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
