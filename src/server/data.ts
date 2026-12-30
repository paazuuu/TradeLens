import "server-only";

import { cache } from "react";

import { redirect } from "next/navigation";

import type {
  Alert,
  Analytics,
  AuthPolicy,
  BrandStat,
  Dashboard,
  KeywordGap,
  Markets,
  Opportunity,
  ProductBundle,
  SeasonalOpportunity,
  SettingsView,
  TradeReport,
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

/** 誰が使えるか。所有者だけに限る設定はバックエンドが持つ。 */
export const getAuthPolicy = cache(async (): Promise<AuthPolicy> => {
  return isDemoMode ? { loginRequired: false, canRegister: false } : api("/auth/policy");
});

/** データの取得。ログインが必要なのに未ログイン・期限切れなら、ログイン画面へ送る。 */
async function read<T>(path: string): Promise<T> {
  try {
    return await api<T>(path);
  } catch (error) {
    if (!(error instanceof ApiError && error.status === 401)) throw error;
  }
  redirect("/auth/login");
}

export async function getDashboard(): Promise<Dashboard> {
  return isDemoMode ? demo.dashboard : read("/dashboard");
}

export const getOpportunities = cache(async (): Promise<Opportunity[]> => {
  return isDemoMode ? demo.opportunities : read("/opportunities");
});

export async function getSeasonal(): Promise<SeasonalOpportunity[]> {
  return isDemoMode ? demo.seasonal : read("/seasonal");
}

export async function getMarkets(): Promise<{ markets: Markets; keywords: KeywordGap[] }> {
  if (isDemoMode) return { markets: demo.markets, keywords: demo.keywords };
  const [markets, keywords] = await Promise.all([read<Markets>("/markets"), read<KeywordGap[]>("/markets/keywords")]);
  return { markets, keywords };
}

export async function getAnalytics(): Promise<{ analytics: Analytics; brands: BrandStat[] }> {
  if (isDemoMode) return { analytics: demo.analytics, brands: demo.brands };
  const [analytics, brands] = await Promise.all([
    read<Analytics>("/analytics"),
    read<BrandStat[]>("/analytics/brands"),
  ]);
  return { analytics, brands };
}

/** 商品詳細のデータ一式。存在しない商品は null。 */
export async function getProduct(id: string): Promise<ProductBundle | null> {
  if (isDemoMode) return Object.hasOwn(demo.products, id) ? demo.products[id] : null;
  const path = `/products/${encodeURIComponent(id)}`;
  try {
    const [detail, history, forecast, oem, similar, reviews] = await Promise.all([
      read<ProductBundle["detail"]>(path),
      read<ProductBundle["history"]>(`${path}/price-history`),
      read<ProductBundle["forecast"]>(`${path}/forecast`),
      read<ProductBundle["oem"]>(`${path}/oem-analysis`),
      read<ProductBundle["similar"]>(`${path}/similar`),
      read<ProductBundle["reviews"]>(`${path}/reviews`),
    ]);
    return { detail, history, forecast, oem, similar, reviews };
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export async function getWatchlist(): Promise<WatchItem[]> {
  return isDemoMode ? readDemoWatchlist() : read("/watchlists");
}

export async function getAlerts(): Promise<Alert[]> {
  return isDemoMode ? demo.alerts : read("/alerts");
}

export async function getTrades(): Promise<TradeReport> {
  return isDemoMode ? demo.trades : read("/trades");
}

/** 計算条件。デモには保存先も再計算する仕組みもないため、ログイン中だけ使う。 */
export async function getSettings(): Promise<SettingsView> {
  return read("/settings");
}
