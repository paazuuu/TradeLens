import { z } from "zod";

import type { TradeCreate, TradeDirection, TradeInput } from "@/lib/api/types";

/** 実績の入力の検証。フォームと Server Function で共有し、範囲はバックエンドの TradeInput と同じ。 */

export type TradeField = keyof TradeCreate;

const fields = {
  purchasedOn: z.iso.date().refine((value) => value >= "2000-01-01"),
  quantity: z.number().int().min(1).max(1_000_000),
  unitCost: z.number().gt(0).max(100_000_000),
  exchangeRate: z.number().gt(0).max(1000),
  soldQuantity: z.number().int().min(0),
  salesTotal: z.number().min(0).max(100_000_000_000),
  costsTotal: z.number().int().min(0).max(10_000_000_000).nullable(),
  closed: z.boolean(),
  note: z.string().trim().max(500),
};

function checkSales(trade: z.core.ParsePayload<TradeInput>): void {
  const { quantity, soldQuantity, salesTotal } = trade.value;
  if (soldQuantity > quantity) {
    trade.issues.push({ code: "custom", path: ["soldQuantity"], input: soldQuantity });
  }
  if (soldQuantity > 0 !== salesTotal > 0) {
    trade.issues.push({ code: "custom", path: ["salesTotal"], input: salesTotal });
  }
}

export const tradeSchema: z.ZodType<TradeInput> = z.object(fields).check(checkSales);

export const newTradeSchema: z.ZodType<TradeCreate> = z
  .object({ ...fields, productId: z.string().min(1).max(64), direction: z.enum(["JP_TO_CN", "CN_TO_JP"]) })
  .check(checkSales);

export type Currency = "JPY" | "CNY";

/** 仕入れは仕入れた国の通貨、売上は売った国の通貨で記録する。 */
export function tradeCurrencies(direction: TradeDirection): { purchase: Currency; sales: Currency } {
  return direction === "CN_TO_JP" ? { purchase: "CNY", sales: "JPY" } : { purchase: "JPY", sales: "CNY" };
}
