"use client";

import type { ExchangeRateInfo, MarketOverview as MarketOverviewData } from "@/lib/api/types";
import { describeRate } from "@/lib/exchange-rate";
import { formatCny, formatCount, formatJpy } from "@/lib/format";
import { useI18n } from "@/lib/i18n/use-i18n";

import { StatStrip } from "../../_components/stat-strip";

export function MarketOverview({
  overview,
  exchangeRate,
}: {
  overview: MarketOverviewData;
  exchangeRate: ExchangeRateInfo;
}) {
  const { m } = useI18n();
  const k = m.markets;

  // 現地通貨を主に見せ、円は換算した目安として添える。
  const chinaYen = formatJpy(overview.chinaAvgPrice);
  const chinaCny = overview.chinaAvgPriceCny === null ? null : formatCny(overview.chinaAvgPriceCny);

  return (
    <StatStrip
      className="lg:grid-cols-4"
      stats={[
        { label: k.japanAvgPrice, value: formatJpy(overview.japanAvgPrice) },
        {
          label: k.chinaAvgPrice,
          value: chinaCny ?? chinaYen,
          hint: chinaCny ? `≈${chinaYen} ・ ${m.fx.oneYuan} = ${describeRate(exchangeRate, m)}` : m.fx.convertedOnly,
        },
        {
          label: k.avgCompetitors,
          value: `${formatCount(overview.japanAvgCompetitors)} / ${formatCount(overview.chinaAvgCompetitors)}`,
          hint: k.japanSlashChina,
        },
        {
          label: k.avgDemand,
          value: `${formatCount(overview.japanAvgDemand)} / ${formatCount(overview.chinaAvgDemand)}`,
          hint: k.japanSlashChina,
        },
      ]}
    />
  );
}
