"""API スキーマ（Pydantic）。フロントの型はここから OpenAPI 経由で生成する（scripts/export_frontend.py）。

レスポンスは camelCase。定義を変えたら再生成し、生成物もコミットする。
"""

from __future__ import annotations

from datetime import date, datetime
from enum import StrEnum
from typing import Annotated, Literal, Self

from pydantic import BaseModel, ConfigDict, Field, model_validator
from pydantic.alias_generators import to_camel


class CamelModel(BaseModel):
    """camelCase エイリアスで入出力する基底モデル（snake_case でも受け付ける）。"""

    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


Market = Literal["JP", "CN"]
Percent = Annotated[int, Field(ge=0, le=100)]
NonNegativeYen = Annotated[int, Field(ge=0, le=100_000_000)]


class TradeDirection(StrEnum):
    JP_TO_CN = "JP_TO_CN"
    CN_TO_JP = "CN_TO_JP"


class Season(StrEnum):
    SPRING = "Spring"
    SUMMER = "Summer"
    AUTUMN = "Autumn"
    WINTER = "Winter"
    ALL_YEAR = "AllYear"


class RiskLevel(StrEnum):
    LOW = "Low"
    MEDIUM = "Medium"
    HIGH = "High"


class MatchType(StrEnum):
    EXACT = "EXACT"
    BRAND_MATCH = "BRAND_MATCH"
    MODEL_MATCH = "MODEL_MATCH"
    SIMILAR = "SIMILAR"
    OEM_CANDIDATE = "OEM_CANDIDATE"
    UNMATCHED = "UNMATCHED"


class SizeTier(StrEnum):
    S = "S"
    M = "M"
    L = "L"


class ReasonCode(StrEnum):
    HIGH_MARGIN = "highMargin"
    PRICE_GAP = "priceGap"
    LOW_COMPETITION = "lowCompetition"
    HIGH_DEMAND = "highDemand"
    SEASONAL_PEAK = "seasonalPeak"
    STABLE_SUPPLY = "stableSupply"


class BuyVerdict(StrEnum):
    """仕入れの判定。skip = 見送り、verify = 確かめてから、clear = 自動で見つかる懸念なし。"""

    SKIP = "skip"
    VERIFY = "verify"
    CLEAR = "clear"


class ConcernCode(StrEnum):
    LOSS = "loss"
    HIGH_RISK = "highRisk"
    NOT_SAME_PRODUCT = "notSameProduct"
    THIN_BUFFER = "thinBuffer"
    DEMAND_UNKNOWN = "demandUnknown"
    STALE_PRICE = "stalePrice"


class MarketSnapshot(CamelModel):
    """片方の市場の現在値。取得元が返さない指標は None（0 とは区別する）。"""

    price: int
    competitors: int | None
    demand_index: int | None
    review_count: int | None
    # 人民元で取得した価格。円の price はこれを為替で換算したもの。
    original_cny: float | None = None
    # どこの・いつの価格か。架空の商品では None。
    source: str | None = None
    source_url: str | None = None
    checked_at: datetime | None = None


class CostBreakdown(CamelModel):
    purchase_price: int
    intl_shipping: int
    domestic_shipping: int
    import_tax: int
    platform_fee: int
    packaging: int
    other: int


class Economics(CamelModel):
    sell_price: int
    cost: CostBreakdown
    total_cost: int
    estimated_profit: int
    margin_rate: float
    roi: float
    # 売価に比例する手数料だけで 100% を超える設定では、いくらで売っても黒字にならないため null。
    break_even_sell_price: int | None
    # 売価・仕入価格を変えて計算し直すための料率。
    import_tax_rate: float
    platform_fee_rate: float
    other_rate: float


class BuyCheck(CamelModel):
    verdict: BuyVerdict
    concerns: list[ConcernCode]
    # 売価が下がり、為替も不利に動いたときの利益。
    stressed_profit: int


class PurchaseLimits(CamelModel):
    """仕入価格の上限。元の金額は、中国で仕入れ、元の価格がわかる商品だけ。"""

    # これを超えると赤字。
    break_even: int | None
    break_even_cny: float | None
    # ここまでなら、売価と為替が不利に動いても赤字にならない。
    safe: int | None
    safe_cny: float | None


ExchangeRateSource = Literal["ecb", "manual", "default", "user"]


class ExchangeRateInfo(CamelModel):
    """円換算に使っているレート（1 元あたりの円）。

    ecb = 参考レート、manual = 運用者の登録、user = 本人の計算条件、default = 未取得のときの仮の値。
    """

    rate: float
    source: ExchangeRateSource
    as_of: date | None


class FxScenario(CamelModel):
    """為替が change_rate だけ動いたときの利益。"""

    change_rate: float
    exchange_rate: float
    estimated_profit: int
    margin_rate: float


class Opportunity(CamelModel):
    id: str
    name: str
    brand: str
    category: str
    sub_category: str
    image_url: str | None = None
    best_direction: TradeDirection
    japan_price: int
    china_price: int
    china_price_cny: float | None
    price_gap_rate: float
    estimated_profit: int
    margin_rate: float
    seasonality: Season
    risk: RiskLevel
    score: int
    match_type: MatchType
    match_confidence: int | None
    buy_check: BuyCheck
    is_demo: bool


class ProductDetail(CamelModel):
    id: str
    name: str
    brand: str
    category: str
    sub_category: str
    model: str
    image_url: str | None = None
    best_direction: TradeDirection
    seasonality: Season
    risk: RiskLevel
    match_type: MatchType
    match_confidence: int | None
    score: int
    japan: MarketSnapshot
    china: MarketSnapshot
    price_gap_rate: float
    economics: Economics
    exchange_rate: ExchangeRateInfo
    fx_scenarios: list[FxScenario]
    # 利益が 0 になるレート。中国から仕入れるなら上限、中国で売るなら下限にあたる。
    break_even_exchange_rate: float | None
    reasons: list[ReasonCode]
    buy_check: BuyCheck
    purchase_limits: PurchaseLimits
    is_demo: bool
    source: str
    retrieved_at: datetime | None


class ResearchDirection(StrEnum):
    JP_TO_CN = "JP_TO_CN"
    CN_TO_JP = "CN_TO_JP"
    BOTH = "BOTH"


class ResearchOptions(CamelModel):
    category: str = Field(min_length=1, max_length=100)
    direction: ResearchDirection = ResearchDirection.BOTH
    include_seasonal: bool = True
    include_oem: bool = True
    include_similar: bool = True
    min_margin: float = Field(default=10, ge=0, le=100)
    min_score: Percent = 50


class ResearchResult(CamelModel):
    # カテゴリーに該当した登録商品数。0 なら、そのカテゴリーのデータ自体が無い。
    products_analyzed: int
    opportunities_found: int
    jp_to_cn: int
    cn_to_jp: int


class ResearchJob(CamelModel):
    id: str
    status: str
    options: ResearchOptions
    result: ResearchResult


class ResearchRun(ResearchJob):
    """実行直後の応答。条件に合った商品そのものを含む。"""

    matches: list[Opportunity]


class MarketAggregate(CamelModel):
    avg_price: int
    avg_price_cny: float | None = None
    median_price: int
    avg_competitors: int | None
    avg_demand: int | None


class MarketComparisonRow(CamelModel):
    sub_category: str
    product_count: int
    japan: MarketAggregate
    china: MarketAggregate
    avg_score: int
    dominant_direction: TradeDirection | None = None


class MarketOverview(CamelModel):
    japan_avg_price: int
    china_avg_price: int
    china_avg_price_cny: float | None
    japan_avg_competitors: int | None
    china_avg_competitors: int | None
    japan_avg_demand: int | None
    china_avg_demand: int | None


class MarketsResponse(CamelModel):
    exchange_rate: ExchangeRateInfo
    overview: MarketOverview
    comparison: list[MarketComparisonRow]


class DashboardKpis(CamelModel):
    total_products: int
    promising: int
    # 有望のうち、仕入れる前に確かめることが残る商品。
    promising_to_verify: int
    jp_to_cn: int
    cn_to_jp: int
    seasonal: int
    avg_margin: float


class TopOpportunity(CamelModel):
    id: str
    name: str
    sub_category: str
    best_direction: TradeDirection
    score: int
    estimated_profit: int
    margin_rate: float
    top_reason: ReasonCode | None = None
    buy_check: BuyCheck


class TopListItem(CamelModel):
    id: str
    name: str
    direction: TradeDirection
    value: float


class DashboardResponse(CamelModel):
    kpis: DashboardKpis
    top_opportunities: list[TopOpportunity]
    top_price_gap: list[TopListItem]
    top_margin: list[TopListItem]
    top_demand: list[TopListItem]
    top_seasonal: list[SeasonalOpportunity]


class DirectionSplit(CamelModel):
    direction: TradeDirection
    count: int
    avg_profit: int


class SubCategoryScore(CamelModel):
    sub_category: str
    avg_score: int
    count: int


class MarginBucket(CamelModel):
    id: Literal["lt10", "10to20", "20to30", "gte30"]
    label: str
    count: int


class ProfitByProduct(CamelModel):
    id: str
    name: str
    estimated_profit: int
    direction: TradeDirection


class AnalyticsResponse(CamelModel):
    direction_split: list[DirectionSplit]
    sub_category_scores: list[SubCategoryScore]
    margin_distribution: list[MarginBucket]
    profit_by_product: list[ProfitByProduct]


class MatchRequest(CamelModel):
    japan_name: str = Field(max_length=400)
    china_name: str = Field(max_length=400)
    japan_brand: str | None = Field(default=None, max_length=200)
    china_brand: str | None = Field(default=None, max_length=200)
    japan_model: str | None = Field(default=None, max_length=200)
    china_model: str | None = Field(default=None, max_length=200)


class MatchSignals(CamelModel):
    name_similarity: float
    model_match: bool
    brand_match: bool


class MatchResult(CamelModel):
    match_type: MatchType
    confidence: int
    signals: MatchSignals


class MarketPriceInput(CamelModel):
    market: Market
    price: float = Field(gt=0, le=100_000_000)  # 原通貨での価格
    currency: Literal["JPY", "CNY"] = "JPY"
    competitors: int | None = Field(default=None, ge=0)
    demand_index: Percent | None = None
    review_count: int | None = Field(default=None, ge=0)
    source: str | None = Field(default=None, max_length=200)
    # 画面でリンクになるため、http(s) 以外は受け付けない。
    source_url: str | None = Field(default=None, max_length=1000, pattern=r"^https?://\S+$")


class ProductImport(CamelModel):
    id: str = Field(min_length=1, max_length=64)
    name: str = Field(min_length=1, max_length=400)
    brand: str = Field(max_length=200)
    category: str = Field(min_length=1, max_length=200)
    sub_category: str = Field(max_length=200)
    model: str = Field(default="", max_length=200)
    size_tier: SizeTier = SizeTier.M
    seasonality: Season = Season.ALL_YEAR
    risk: RiskLevel = RiskLevel.MEDIUM
    match_type: MatchType = MatchType.SIMILAR
    # 照合の確からしさ。取得元が示さなければ不明のまま残す。
    match_confidence: Percent | None = None
    image_url: str | None = Field(default=None, max_length=1000)
    japan: MarketPriceInput
    china: MarketPriceInput


class IngestResponse(CamelModel):
    imported: int
    products: int
    market_prices: int


class CsvErrorCode(StrEnum):
    NOT_UTF8 = "notUtf8"
    TOO_LARGE = "tooLarge"
    TOO_MANY_ROWS = "tooManyRows"
    MALFORMED = "malformed"
    EMPTY = "empty"
    MISSING_COLUMN = "missingColumn"
    UNKNOWN_COLUMN = "unknownColumn"
    DUPLICATE_COLUMN = "duplicateColumn"
    EXTRA_CELLS = "extraCells"
    MISSING_VALUE = "missingValue"
    INVALID_VALUE = "invalidValue"
    DUPLICATE_PRODUCT = "duplicateProduct"


class CsvError(CamelModel):
    """直す場所。行・列を特定できない誤り（文字コードなど）では None。"""

    line: int | None = None
    column: str | None = None
    code: CsvErrorCode


class CsvPreviewRow(CamelModel):
    line: int
    name: str
    category: str
    japan_price: float
    china_price: float


class CsvImportResult(CamelModel):
    """誤りが 1 つでもあれば imported は 0 で、DB は変わっていない。"""

    valid_rows: int
    imported: int
    demo_removed: int
    error_count: int
    errors: list[CsvError]
    preview: list[CsvPreviewRow]


class FetchRequest(CamelModel):
    """登録済みデータ源からの取り込み要求。"""

    source_name: str
    query: str = Field(default="", max_length=200)
    limit: int = Field(default=20, ge=1, le=200)


class ExchangeRateInput(CamelModel):
    """CNY→JPY レートの登録。最新のものが価格の円換算に使われる。"""

    rate: float = Field(gt=0, le=1000)


class UserSettingsIn(CamelModel):
    """ユーザーごとの計算条件。None は「標準値に従う」を表す（送料はサイズ帯別の標準額になる）。"""

    exchange_rate: float | None = Field(default=None, gt=0, le=1000)
    intl_shipping: NonNegativeYen | None = None
    domestic_shipping: NonNegativeYen | None = None
    import_tax_rate: float | None = Field(default=None, ge=0, le=100)
    platform_fee_rate: float | None = Field(default=None, ge=0, le=100)
    min_margin: float = Field(default=10, ge=0, le=100)
    min_score: Percent = 50


class SettingsDefaults(CamelModel):
    """未入力の項目に適用される標準値。"""

    exchange_rate: ExchangeRateInfo
    intl_shipping: dict[SizeTier, int]
    domestic_shipping: dict[SizeTier, int]
    import_tax_rate: float
    platform_fee_rate: float


class SettingsOut(CamelModel):
    settings: UserSettingsIn
    defaults: SettingsDefaults


class AlertOut(CamelModel):
    id: int
    kind: Literal["opportunity", "season"]
    product_id: str
    product_name: str
    created_at: datetime
    read_at: datetime | None
    # opportunity: score と前回通知時の score（初回は None）
    direction: TradeDirection | None = None
    score: int | None = None
    previous_score: int | None = None
    estimated_profit: int | None = None
    # season
    days_to_peak: int | None = None
    recommended_buy_month: int | None = None


class MonitoringResult(CamelModel):
    watched_users: int
    alerts_created: int


class WatchlistCreate(CamelModel):
    kind: Literal["category", "product"]
    value: str = Field(min_length=1, max_length=400)


class WatchlistItemOut(CamelModel):
    id: int
    kind: Literal["category", "product"]
    value: str
    # 商品なら商品名、カテゴリーなら value と同じ。
    label: str


# ---- 実績（仕入れてから売り切るまでの記録）----


class TradeStatus(StrEnum):
    SELLING = "selling"
    # 売り終えたが、費用がわからないため損益を確定できない。
    COSTS_MISSING = "costsMissing"
    FINISHED = "finished"


class TradeCause(StrEnum):
    """予測との差が生まれた場所。"""

    PURCHASE_PRICE = "purchasePrice"
    SELL_PRICE = "sellPrice"
    COSTS = "costs"
    UNSOLD = "unsold"


class TradeInput(CamelModel):
    """1 回の仕入れ。仕入単価は仕入れた国の通貨、売上は売った国の通貨、費用は円。"""

    purchased_on: date = Field(ge=date(2000, 1, 1))
    quantity: int = Field(ge=1, le=1_000_000)
    unit_cost: float = Field(gt=0, le=100_000_000)
    # 1 元あたりの円。元で払った、または受け取った金額をこれで円に直す。
    exchange_rate: float = Field(gt=0, le=1000)
    sold_quantity: int = Field(default=0, ge=0)
    sales_total: float = Field(default=0, ge=0, le=100_000_000_000)
    # 送料・税・手数料などの合計。None は「まだわからない」で、0 円とは区別する。
    costs_total: int | None = Field(default=None, ge=0, le=10_000_000_000)
    # 売れ残りがあっても、もう売らない。
    closed: bool = False
    note: str = Field(default="", max_length=500)

    @model_validator(mode="after")
    def _sales_match_quantity(self) -> Self:
        if self.sold_quantity > self.quantity:
            raise ValueError("sold_quantity must not exceed quantity")
        if (self.sold_quantity > 0) != (self.sales_total > 0):
            raise ValueError("sold_quantity and sales_total must be entered together")
        return self


class TradeCreate(TradeInput):
    product_id: str = Field(min_length=1, max_length=64)
    direction: TradeDirection


class TradePlan(CamelModel):
    """記録した時点の、1 個あたりの予測（円）。後から価格や計算条件が変わっても書き換えない。"""

    sell_price: int
    purchase_price: int
    costs: int
    profit: int
    score: int
    verdict: BuyVerdict


class TradeEffects(CamelModel):
    """予測との差の内訳（円）。項目は TradeCause と同じ。"""

    purchase_price: int
    sell_price: int
    costs: int
    unsold: int


class TradeResult(CamelModel):
    """売り終えた仕入れの損益（円）。effects の合計は difference と一致する。"""

    profit: int
    planned_profit: int
    difference: int
    effects: TradeEffects
    # 差をいちばん大きくした要因。予測どおりなら None。
    main_cause: TradeCause | None


class TradeOut(TradeInput):
    id: int
    product_id: str
    product_name: str
    direction: TradeDirection
    created_at: datetime
    plan: TradePlan
    status: TradeStatus
    # 入力済みの売上から、仕入れと費用を引いた額（円）。売っている途中はマイナスから始まる。
    balance: int
    result: TradeResult | None


class VerdictResult(CamelModel):
    """仕入れの判定ごとの結果。判定が当たっているかを見る。"""

    verdict: BuyVerdict
    trades: int
    profitable: int
    planned_profit: int
    profit: int


class TradeSummary(CamelModel):
    """売り終えて費用もわかっている仕入れの集計。ずれは予測を 0 とした比率。"""

    finished: int
    selling: int
    costs_missing: int
    profit: int
    planned_profit: int
    # 販売中の仕入れで、まだ売上で取り戻していない額。
    unrecovered: int
    purchase_price_gap: float | None
    sell_price_gap: float | None
    costs_gap: float | None
    unsold_rate: float | None
    by_verdict: list[VerdictResult]


class TradeReport(CamelModel):
    trades: list[TradeOut]
    summary: TradeSummary
    # 新しく記録するときの初期値。
    exchange_rate: ExchangeRateInfo


class RegisterRequest(CamelModel):
    email: str = Field(max_length=320, pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
    password: str = Field(min_length=8, max_length=200)
    display_name: str | None = Field(default=None, max_length=200)


class LoginRequest(CamelModel):
    email: str = Field(max_length=320)
    password: str = Field(max_length=200)


class AuthPolicy(CamelModel):
    """ログイン画面の出し分けに使う。"""

    # true なら所有者だけが使える。登録には運用トークンも必要。
    login_required: bool
    can_register: bool


class UserOut(CamelModel):
    id: str
    email: str
    display_name: str | None = None


class TokenResponse(CamelModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int  # 秒
    user: UserOut


class SeasonalOpportunity(CamelModel):
    id: str
    name: str
    sub_category: str
    best_direction: TradeDirection
    season: Season
    peak_month: int
    days_to_peak: int
    recommended_buy_month: int
    urgency: Literal["hot", "soon", "watch", "later"]
    current_score: int
    estimated_profit: int


# ---- 価格履歴・予測（Phase 2, セクション 41・47）----


class TimeSeriesPoint(CamelModel):
    """月次時系列の 1 点。date は "YYYY-MM"。"""

    date: str
    price: int
    # 人民元での価格。price はこれを現在のレートで換算した円で、為替の変動を含まない。
    price_cny: float | None = None
    demand: int | None


class ForecastPoint(CamelModel):
    """予測時系列の 1 点。date は "YYYY-MM"。"""

    date: str
    value: float


class PriceHistoryResponse(CamelModel):
    """商品 1 件の日中価格・需要履歴。synthetic=True は実績ではなく生成したデモ系列。"""

    product_id: str
    synthetic: bool
    japan: list[TimeSeriesPoint]
    china: list[TimeSeriesPoint]


class ForecastSeries(CamelModel):
    """1 系列の外挿結果。"""

    points: list[ForecastPoint]
    # 季節変動を除いたトレンドの傾き（1 か月あたり）。
    slope_per_month: float
    # 過去データへの当てはまり（決定係数 x100）。将来の的中率ではない。
    fit: Percent


class ProductForecastResponse(CamelModel):
    """販売市場の価格・需要の外挿。履歴が足りない系列は None。"""

    product_id: str
    market: Market
    best_direction: TradeDirection
    synthetic: bool
    # 外挿に必要な月数と、実際にある月数。
    required_months: int
    available_months: int
    # 見通しは現地通貨で出す。円に直すと、将来の為替まで予測したことになるため。
    price_currency: Literal["JPY", "CNY"]
    price_forecast: ForecastSeries | None
    demand_forecast: ForecastSeries | None


# ---- OEM 分析（Phase 2, セクション 41・88 の 15）----


class OemSignal(StrEnum):
    NO_BRAND = "noBrand"
    OEM_MATCH_TYPE = "oemMatchType"
    LARGE_PRICE_GAP = "largePriceGap"
    MASS_PRODUCTION = "massProduction"
    WEAK_BRAND_SIGNAL = "weakBrandSignal"


class OemAnalysis(CamelModel):
    """1 商品の OEM 可能性分析。"""

    product_id: str
    score: int  # 0-100（OEM 可能性）
    verdict: Literal["likely", "possible", "unlikely"]
    supply_stability: float  # 0-1
    signals: list[OemSignal]


class SimilarProduct(CamelModel):
    """類似・代替候補 1 件（Phase 2）。"""

    id: str
    name: str
    brand: str
    sub_category: str
    similarity: int  # 0-100
    best_direction: TradeDirection
    score: int  # Opportunity Score
    estimated_profit: int


class BrandStat(CamelModel):
    """ブランド別の集計（Phase 2）。"""

    brand: str
    product_count: int
    avg_score: int
    avg_margin_rate: float
    total_estimated_profit: int
    avg_competitors: int | None
    competition_level: Literal["low", "medium", "high"] | None
    oem_share: float  # 0-1
    dominant_direction: TradeDirection | None


class ReviewAspect(CamelModel):
    """観点別のレビュー評価（Phase 2）。"""

    aspect: Literal["quality", "price", "delivery", "durability", "design", "usability"]
    sentiment: int  # 0-100
    mentions: int


class ReviewAnalysis(CamelModel):
    """デモ商品向けのレビュー分析の見本。実レビュー本文は未接続のため、実商品では返さない。"""

    product_id: str
    overall: int  # 0-100
    positive: int  # %
    neutral: int  # %
    negative: int  # %
    sample_size: int
    aspects: list[ReviewAspect]


class KeywordGap(CamelModel):
    """中日市場のキーワード強度差 1 件（Phase 2）。"""

    keyword: str
    product_count: int
    jp_strength: Percent
    cn_strength: Percent
    gap: int  # jp_strength - cn_strength
    bias: Literal["jp", "cn", "balanced"]


# 前方参照（SeasonalOpportunity）の解決。
DashboardResponse.model_rebuild()
