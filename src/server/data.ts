import "server-only";

import { cache } from "react";

import type {
  Alert,
  Analytics,
  BrandStat,
  Dashboard,
  KeywordGap,
  Markets,
  Opportunity,
  ProductBundle,
  SeasonalOpportunity,
  SettingsView,
  User,
  WatchItem,
} from "@/lib/api/types";

import { ApiError, api, isDemoMode } from "./api";
import { demo, readDemoWatchlist } from "./demo";

/** 画面が読むデータ。Server Component から呼ぶ。API の障害は例外のまま投げ、error.tsx が受け止める。 */

/** ログイン中のユーザー。未ログイン・期限切れは null。1 リクエスト内では一度だけ問い合わせる。 */
export const getUser = cache(async (): Promise<User | null> => {
  if (isDemoMode) return null;
  try {
    return await api<User>("/auth/me");
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
});

export async function getDashboard(): Promise<Dashboard> {
  return isDemoMode ? demo.dashboard : api("/dashboard");
}

export const getOpportunities = cache(async (): Promise<Opportunity[]> => {
  return isDemoMode ? demo.opportunities : api("/opportunities");
});

export async function getSeasonal(): Promise<SeasonalOpportunity[]> {
  return isDemoMode ? demo.seasonal : api("/seasonal");
}

export async function getMarkets(): Promise<{ markets: Markets; keywords: KeywordGap[] }> {
  if (isDemoMode) return { markets: demo.markets, keywords: demo.keywords };
  const [markets, keywords] = await Promise.all([api<Markets>("/markets"), api<KeywordGap[]>("/markets/keywords")]);
  return { markets, keywords };
}

export async function getAnalytics(): Promise<{ analytics: Analytics; brands: BrandStat[] }> {
  if (isDemoMode) return { analytics: demo.analytics, brands: demo.brands };
  const [analytics, brands] = await Promise.all([api<Analytics>("/analytics"), api<BrandStat[]>("/analytics/brands")]);
  return { analytics, brands };
}

/** 商品詳細のデータ一式。存在しない商品は null。 */
export async function getProduct(id: string): Promise<ProductBundle | null> {
  if (isDemoMode) return Object.hasOwn(demo.products, id) ? demo.products[id] : null;
  const path = `/products/${encodeURIComponent(id)}`;
  try {
    const [detail, history, forecast, oem, similar, reviews] = await Promise.all([
      api<ProductBundle["detail"]>(path),
      api<ProductBundle["history"]>(`${path}/price-history`),
      api<ProductBundle["forecast"]>(`${path}/forecast`),
      api<ProductBundle["oem"]>(`${path}/oem-analysis`),
      api<ProductBundle["similar"]>(`${path}/similar`),
      api<ProductBundle["reviews"]>(`${path}/reviews`),
    ]);
    return { detail, history, forecast, oem, similar, reviews };
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export async function getWatchlist(): Promise<WatchItem[]> {
  return isDemoMode ? readDemoWatchlist() : api("/watchlists");
}

export async function getAlerts(): Promise<Alert[]> {
  return isDemoMode ? demo.alerts : api("/alerts");
}

/** 計算条件。デモには保存先も再計算する仕組みもないため、ログイン中だけ使う。 */
export async function getSettings(): Promise<SettingsView> {
  return api("/settings");
}
