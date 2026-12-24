import { z } from "zod";

import type { ResearchOptions, UserSettings } from "@/lib/api/types";

/** フォームと Server Function で共有する入力の検証。範囲はバックエンドの定義と同じ。 */

export const researchOptionsSchema: z.ZodType<ResearchOptions> = z.object({
  category: z.string().trim().min(1).max(100),
  direction: z.enum(["BOTH", "JP_TO_CN", "CN_TO_JP"]),
  includeSeasonal: z.boolean(),
  includeOem: z.boolean(),
  includeSimilar: z.boolean(),
  minMargin: z.number().min(0).max(100),
  minScore: z.number().int().min(0).max(100),
});

const yen = z.number().int().min(0).max(100_000_000).nullable();
const percent = z.number().min(0).max(100);

/** null は「標準値に従う」。 */
export const userSettingsSchema: z.ZodType<UserSettings> = z.object({
  exchangeRate: z.number().gt(0).max(1000).nullable(),
  intlShipping: yen,
  domesticShipping: yen,
  importTaxRate: percent.nullable(),
  platformFeeRate: percent.nullable(),
  minMargin: percent,
  minScore: percent.int(),
});

export const DEFAULT_MIN_MARGIN = 10;
export const DEFAULT_MIN_SCORE = 50;
