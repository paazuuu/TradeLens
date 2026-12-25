"""エンジンへの入力（CatalogEntry）と、デモ用の架空カタログ。

CatalogEntry は「1 商品の日中市場シグナル」で、価格はすべて円換算済み。
PRODUCT_CATALOG は空の DB に投入するデモデータで、実在の商品・価格ではない。
"""

from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel

from .schemas import MarketSnapshot, MatchType, RiskLevel, Season, SizeTier

# この取得元を持つ商品・履歴は架空データ。応答の is_demo / synthetic で利用者に明示する。
DEMO_SOURCE = "mock-catalog"


class CatalogEntry(BaseModel):
    id: str
    name: str
    brand: str
    category: str
    sub_category: str
    model: str
    size_tier: SizeTier
    seasonality: Season
    risk: RiskLevel
    match_type: MatchType
    match_confidence: int | None
    japan: MarketSnapshot
    china: MarketSnapshot
    image_url: str | None = None
    source: str = DEMO_SOURCE
    retrieved_at: datetime | None = None

    @property
    def is_demo(self) -> bool:
        return self.source == DEMO_SOURCE


# 架空の中国価格を人民元で表すときのレート。
DEMO_EXCHANGE_RATE = 21.0


def _snap(price: int, competitors: int, demand: int, reviews: int) -> MarketSnapshot:
    return MarketSnapshot(price=price, competitors=competitors, demand_index=demand, review_count=reviews)


def _snap_cny(price: int, competitors: int, demand: int, reviews: int) -> MarketSnapshot:
    snap = _snap(price, competitors, demand, reviews)
    return snap.model_copy(update={"original_cny": round(price / DEMO_EXCHANGE_RATE, 2)})


PRODUCT_CATALOG: list[CatalogEntry] = [
    CatalogEntry(
        id="opp-001", name="折りたたみLEDランタン 充電式", brand="OEM", category="キャンプ用品",
        sub_category="LEDランタン", model="LN-220C", size_tier=SizeTier.S,
        seasonality=Season.SUMMER, risk=RiskLevel.LOW,
        match_type=MatchType.OEM_CANDIDATE, match_confidence=86,
        japan=_snap(4980, 28, 82, 1240), china=_snap_cny(1720, 140, 55, 320),
    ),
    CatalogEntry(
        id="opp-002", name="ソロキャンプ用軽量アルミクッカーセット", brand="TrailMate", category="キャンプ用品",
        sub_category="クッカー", model="TM-CK3", size_tier=SizeTier.M,
        seasonality=Season.ALL_YEAR, risk=RiskLevel.LOW,
        match_type=MatchType.MODEL_MATCH, match_confidence=91,
        japan=_snap(6800, 34, 74, 860), china=_snap_cny(2950, 95, 60, 410),
    ),
    CatalogEntry(
        id="opp-003", name="ワンタッチ ドームテント 2人用", brand="TrailMate", category="キャンプ用品",
        sub_category="ワンタッチテント", model="TM-DT2", size_tier=SizeTier.L,
        seasonality=Season.SUMMER, risk=RiskLevel.MEDIUM,
        match_type=MatchType.BRAND_MATCH, match_confidence=78,
        japan=_snap(12800, 46, 78, 540), china=_snap_cny(6400, 120, 58, 260),
    ),
    CatalogEntry(
        id="opp-004", name="折りたたみローチェア アウトドア", brand="OEM", category="キャンプ用品",
        sub_category="ローチェア", model="LC-08", size_tier=SizeTier.M,
        seasonality=Season.ALL_YEAR, risk=RiskLevel.LOW,
        match_type=MatchType.SIMILAR, match_confidence=72,
        japan=_snap(5480, 38, 68, 720), china=_snap_cny(2380, 160, 52, 300),
    ),
    CatalogEntry(
        id="opp-005", name="日本製 高性能ガスバーナー CB缶対応", brand="SoraHeat", category="キャンプ用品",
        sub_category="バーナー", model="SH-B120", size_tier=SizeTier.S,
        seasonality=Season.ALL_YEAR, risk=RiskLevel.HIGH,
        match_type=MatchType.EXACT, match_confidence=96,
        japan=_snap(7200, 22, 64, 1520), china=_snap_cny(13400, 30, 80, 210),
    ),
    CatalogEntry(
        id="opp-006", name="チタン製シングルマグ 450ml", brand="SoraHeat", category="キャンプ用品",
        sub_category="ケトル", model="SH-TM450", size_tier=SizeTier.S,
        seasonality=Season.ALL_YEAR, risk=RiskLevel.LOW,
        match_type=MatchType.EXACT, match_confidence=94,
        japan=_snap(3400, 26, 60, 980), china=_snap_cny(6200, 38, 76, 180),
    ),
    CatalogEntry(
        id="opp-007", name="USB充電式 コンパクトランタン ミニ", brand="OEM", category="キャンプ用品",
        sub_category="USBランタン", model="UL-01", size_tier=SizeTier.S,
        seasonality=Season.SUMMER, risk=RiskLevel.LOW,
        match_type=MatchType.OEM_CANDIDATE, match_confidence=68,
        japan=_snap(2980, 52, 66, 640), china=_snap_cny(980, 180, 50, 220),
    ),
    CatalogEntry(
        id="opp-008", name="折りたたみキャンプテーブル アルミ", brand="TrailMate", category="キャンプ用品",
        sub_category="キャンプテーブル", model="TM-TB60", size_tier=SizeTier.L,
        seasonality=Season.ALL_YEAR, risk=RiskLevel.MEDIUM,
        match_type=MatchType.MODEL_MATCH, match_confidence=83,
        japan=_snap(8900, 44, 62, 480), china=_snap_cny(4600, 110, 54, 190),
    ),
    CatalogEntry(
        id="opp-009", name="ファミリーテント 大型 5人用", brand="OutFieldPro", category="キャンプ用品",
        sub_category="ファミリーテント", model="OFP-FT5", size_tier=SizeTier.L,
        seasonality=Season.SUMMER, risk=RiskLevel.HIGH,
        match_type=MatchType.SIMILAR, match_confidence=61,
        japan=_snap(24800, 58, 70, 320), china=_snap_cny(15200, 90, 56, 140),
    ),
    CatalogEntry(
        id="opp-010", name="ホットサンドメーカー 直火式 IH非対応", brand="OEM", category="キャンプ用品",
        sub_category="ホットサンドメーカー", model="HS-11", size_tier=SizeTier.S,
        seasonality=Season.AUTUMN, risk=RiskLevel.LOW,
        match_type=MatchType.OEM_CANDIDATE, match_confidence=74,
        japan=_snap(3980, 30, 72, 560), china=_snap_cny(1560, 130, 52, 240),
    ),
    CatalogEntry(
        id="opp-011", name="ガスランタン アウトドア用 マントル式", brand="OutFieldPro", category="キャンプ用品",
        sub_category="ガスランタン", model="OFP-GL2", size_tier=SizeTier.M,
        seasonality=Season.AUTUMN, risk=RiskLevel.HIGH,
        match_type=MatchType.BRAND_MATCH, match_confidence=80,
        japan=_snap(9800, 24, 58, 700), china=_snap_cny(16800, 36, 78, 160),
    ),
    CatalogEntry(
        id="opp-012", name="軽量ダウンシュラフ 3シーズン用", brand="OutFieldPro", category="キャンプ用品",
        sub_category="シュラフ", model="OFP-SB3", size_tier=SizeTier.M,
        seasonality=Season.AUTUMN, risk=RiskLevel.MEDIUM,
        match_type=MatchType.SIMILAR, match_confidence=70,
        japan=_snap(11800, 40, 68, 430), china=_snap_cny(5900, 100, 55, 200),
    ),
]


def find_entry(product_id: str) -> CatalogEntry | None:
    return next((entry for entry in PRODUCT_CATALOG if entry.id == product_id), None)
