import "server-only";

import { cookies } from "next/headers";

import { z } from "zod";

import demoJson from "@/data/demo.json";
import type {
  Alert,
  Analytics,
  BrandStat,
  CategoryTree,
  Dashboard,
  KeywordGap,
  Markets,
  Opportunity,
  ProductBundle,
  ResearchOptions,
  ResearchRun,
  SeasonalOpportunity,
  TradeReport,
  WatchItem,
  WatchKind,
} from "@/lib/api/types";

/** バックエンドなしで動くデモ。データはバックエンドの計算結果を書き出したもの（backend/scripts/export_frontend.py）。 */
interface DemoData {
  generatedAt: string;
  opportunities: Opportunity[];
  products: Record<string, ProductBundle>;
  dashboard: Dashboard;
  markets: Markets;
  keywords: KeywordGap[];
  seasonal: SeasonalOpportunity[];
  analytics: Analytics;
  brands: BrandStat[];
  alerts: Alert[];
  trades: TradeReport;
  categoryTrees: Record<string, CategoryTree>;
}

export const demo = demoJson as unknown as DemoData;

/** 保存済みの計算結果を条件で絞り込む。条件の意味はバックエンドの run_research と同じ。 */
export function runDemoResearch(options: ResearchOptions): { run: ResearchRun; tree: CategoryTree } {
  const keyword = options.category.trim().toLowerCase();
  const inScope = demo.opportunities.filter((item) =>
    [item.category, item.subCategory].some((name) => name.toLowerCase().includes(keyword)),
  );
  const matches = inScope.filter(
    (item) =>
      (options.direction === "BOTH" || item.bestDirection === options.direction) &&
      item.score >= options.minScore &&
      item.marginRate * 100 >= options.minMargin &&
      (options.includeOem || item.matchType !== "OEM_CANDIDATE") &&
      (options.includeSimilar || item.matchType !== "SIMILAR") &&
      (options.includeSeasonal || item.seasonality === "AllYear"),
  );
  const exports = matches.filter((item) => item.bestDirection === "JP_TO_CN").length;
  const known = Object.hasOwn(demo.categoryTrees, options.category);
  const tree: CategoryTree = known
    ? demo.categoryTrees[options.category]
    : {
        category: options.category,
        subCategories: [],
        source: "rule",
      };
  return {
    run: {
      id: "demo",
      status: "completed",
      options,
      result: {
        productsAnalyzed: inScope.length,
        opportunitiesFound: matches.length,
        jpToCn: exports,
        cnToJp: matches.length - exports,
      },
      matches,
    },
    tree,
  };
}

const WATCHLIST_COOKIE = "tradelens_demo_watchlist";
const MAX_DEMO_WATCHES = 20;

const storedWatches = z.array(z.object({ id: z.number(), kind: z.enum(["category", "product"]), value: z.string() }));

export async function readDemoWatchlist(): Promise<WatchItem[]> {
  const raw = (await cookies()).get(WATCHLIST_COOKIE)?.value;
  if (!raw) return [];
  try {
    return storedWatches.parse(JSON.parse(raw)).map((item) => ({
      ...item,
      label: item.kind === "product" ? (demo.products[item.value]?.detail.name ?? item.value) : item.value,
    }));
  } catch {
    return [];
  }
}

async function writeDemoWatchlist(items: WatchItem[]): Promise<void> {
  const value = JSON.stringify(items.map(({ id, kind, value: watched }) => ({ id, kind, value: watched })));
  (await cookies()).set(WATCHLIST_COOKIE, value, { httpOnly: true, sameSite: "lax", maxAge: 60 * 60 * 24 * 30 });
}

export async function addDemoWatch(kind: WatchKind, value: string): Promise<void> {
  const items = await readDemoWatchlist();
  if (items.length >= MAX_DEMO_WATCHES || items.some((item) => item.kind === kind && item.value === value)) return;
  const id = Math.max(0, ...items.map((item) => item.id)) + 1;
  await writeDemoWatchlist([...items, { id, kind, value, label: value }]);
}

export async function removeDemoWatch(id: number): Promise<void> {
  await writeDemoWatchlist((await readDemoWatchlist()).filter((item) => item.id !== id));
}
