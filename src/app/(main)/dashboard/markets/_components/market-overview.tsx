"use client";

import { Coins, TrendingUp, Users } from "lucide-react";

import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { ExchangeRateInfo, MarketOverview as MarketOverviewData } from "@/lib/api/types";
import { describeRate } from "@/lib/exchange-rate";
import { formatCny, formatCount, formatJpy } from "@/lib/format";
import { useI18n } from "@/lib/i18n/use-i18n";

export function MarketOverview({
  overview,
  exchangeRate,
}: {
  overview: MarketOverviewData;
  exchangeRate: ExchangeRateInfo;
}) {
  const { m } = useI18n();

  // 現地通貨を主に見せ、円は換算した目安として添える。
  const chinaYen = formatJpy(overview.chinaAvgPrice);
  const chinaCny = overview.chinaAvgPriceCny === null ? null : formatCny(overview.chinaAvgPriceCny);

  const cards = [
    {
      title: m.markets.japanAvgPrice,
      value: formatJpy(overview.japanAvgPrice),
      hint: `${m.markets.chinaAvgPrice}: ${chinaCny ?? chinaYen}`,
      icon: Coins,
    },
    {
      title: m.markets.chinaAvgPrice,
      value: chinaCny ?? chinaYen,
      hint: chinaCny ? `≈${chinaYen} ・ ${m.fx.oneYuan}: ${describeRate(exchangeRate, m)}` : m.fx.convertedOnly,
      icon: Coins,
    },
    {
      title: m.markets.avgCompetitors,
      value: m.markets.japanChinaHint(
        formatCount(overview.japanAvgCompetitors),
        formatCount(overview.chinaAvgCompetitors),
      ),
      hint: m.productDetail.competitors,
      icon: Users,
    },
    {
      title: m.markets.avgDemand,
      value: m.markets.japanChinaHint(formatCount(overview.japanAvgDemand), formatCount(overview.chinaAvgDemand)),
      hint: m.productDetail.demand,
      icon: TrendingUp,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => (
        <Card key={card.title}>
          <CardHeader>
            <CardTitle className="font-normal text-muted-foreground text-sm">{card.title}</CardTitle>
            <CardDescription className="text-2xl text-foreground tabular-nums leading-none tracking-tight">
              {card.value}
            </CardDescription>
            <CardAction className="grid size-6 place-items-center rounded-sm bg-muted">
              <card.icon className="size-3 text-foreground" />
            </CardAction>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground text-sm">{card.hint}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
