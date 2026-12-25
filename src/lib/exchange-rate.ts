import type { ExchangeRateInfo } from "@/lib/api/types";
import type { Messages } from "@/lib/i18n/messages";

/** 「24.248 円（欧州中央銀行の参考レート, 2026-12-24）」のように、レートを出どころと日付まで示す。 */
export function describeRate({ rate, source, asOf }: ExchangeRateInfo, m: Messages): string {
  const origin = m.fx.source[source];
  return `${m.fx.yen(rate)}（${asOf ? `${origin}, ${asOf}` : origin}）`;
}
