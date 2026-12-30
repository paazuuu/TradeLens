/**
 * API の型。バックエンドの定義（backend/app/schemas.py）から生成した schema.d.ts に名前を付けたもの。
 * 形を変えるときはバックエンド側を直し、README の手順で再生成する。
 */

import type { components } from "./schema";

type Schemas = components["schemas"];

export type TradeDirection = Schemas["TradeDirection"];
export type Season = Schemas["Season"];
export type RiskLevel = Schemas["RiskLevel"];
export type MatchType = Schemas["MatchType"];
export type ReasonCode = Schemas["ReasonCode"];
export type SizeTier = Schemas["SizeTier"];
export type BuyVerdict = Schemas["BuyVerdict"];
export type ConcernCode = Schemas["ConcernCode"];
export type BuyCheck = Schemas["BuyCheck"];

export type User = Schemas["UserOut"];
export type AuthPolicy = Schemas["AuthPolicy"];
export type AuthToken = Schemas["TokenResponse"];

export type Opportunity = Schemas["Opportunity"];
export type ProductDetail = Schemas["ProductDetail"];
export type MarketSnapshot = Schemas["MarketSnapshot"];
export type PriceHistory = Schemas["PriceHistoryResponse"];
export type ProductForecast = Schemas["ProductForecastResponse"];
export type ForecastSeries = Schemas["ForecastSeries"];
export type OemAnalysis = Schemas["OemAnalysis"];
export type SimilarProduct = Schemas["SimilarProduct"];
export type ReviewAnalysis = Schemas["ReviewAnalysis"];

export type Dashboard = Schemas["DashboardResponse"];
export type DashboardKpis = Schemas["DashboardKpis"];
export type TopOpportunity = Schemas["TopOpportunity"];
export type TopListItem = Schemas["TopListItem"];
export type SeasonalOpportunity = Schemas["SeasonalOpportunity"];
export type Markets = Schemas["MarketsResponse"];
export type MarketOverview = Schemas["MarketOverview"];
export type MarketComparisonRow = Schemas["MarketComparisonRow"];
export type KeywordGap = Schemas["KeywordGap"];
export type Analytics = Schemas["AnalyticsResponse"];
export type BrandStat = Schemas["BrandStat"];

export type ResearchOptions = Required<Schemas["ResearchOptions"]>;
export type ResearchRun = Schemas["ResearchRun"];
export type CategoryTree = Schemas["CategoryTree"];

export type WatchKind = Schemas["WatchlistCreate"]["kind"];
export type WatchItem = Schemas["WatchlistItemOut"];
export type Alert = Schemas["AlertOut"];
export type UserSettings = Required<Schemas["UserSettingsIn"]>;
export type SettingsDefaults = Schemas["SettingsDefaults"];
export type ExchangeRateInfo = Schemas["ExchangeRateInfo"];
/** 入力の既定値がある項目も、応答では必ず埋まっている。 */
export type Trade = Required<Schemas["TradeOut"]>;
export type TradeReport = Omit<Schemas["TradeReport"], "trades"> & { trades: Trade[] };
export type TradeSummary = Schemas["TradeSummary"];
export type TradeStatus = Schemas["TradeStatus"];
export type TradeCause = Schemas["TradeCause"];
export type TradeInput = Required<Schemas["TradeInput"]>;
export type TradeCreate = Required<Schemas["TradeCreate"]>;
export type CsvImportResult = Schemas["CsvImportResult"];
export type CsvErrorCode = Schemas["CsvErrorCode"];
export type SettingsView = { settings: UserSettings; defaults: SettingsDefaults };

/** 商品詳細画面が使うデータ一式。 */
export interface ProductBundle {
  detail: ProductDetail;
  history: PriceHistory;
  forecast: ProductForecast;
  oem: OemAnalysis;
  similar: SimilarProduct[];
  /** 実レビューが未接続の商品では null。 */
  reviews: ReviewAnalysis | null;
}
