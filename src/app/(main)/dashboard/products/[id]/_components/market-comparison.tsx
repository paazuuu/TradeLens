"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { MarketSnapshot, ProductDetail } from "@/lib/api/types";
import { formatCount, formatJpy, formatPercent } from "@/lib/format";
import { useI18n } from "@/lib/i18n/use-i18n";

function MarketCard({
  market,
  snapshot,
  isSellSide,
}: {
  market: "JP" | "CN";
  snapshot: MarketSnapshot;
  isSellSide: boolean;
}) {
  const { m } = useI18n();
  const p = m.productDetail;
  const rows = [
    { label: p.salesPrice, value: formatJpy(snapshot.price) },
    { label: p.competitors, value: formatCount(snapshot.competitors) },
    { label: p.demand, value: snapshot.demandIndex === null ? "—" : `${snapshot.demandIndex}/100` },
    { label: p.reviews, value: formatCount(snapshot.reviewCount) },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{market === "JP" ? p.japanMarket : p.chinaMarket}</CardTitle>
        <CardAction>
          <Badge variant={isSellSide ? "default" : "outline"}>{isSellSide ? p.sellSide : p.buySide}</Badge>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {rows.map((row) => (
          <div className="flex items-center justify-between text-sm" key={row.label}>
            <span className="text-muted-foreground">{row.label}</span>
            <span className="font-medium tabular-nums">{row.value}</span>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export function MarketComparison({ detail }: { detail: ProductDetail }) {
  const { m } = useI18n();
  const sellsInJapan = detail.bestDirection === "CN_TO_JP";

  return (
    <div className="flex flex-col gap-3">
      <p className="text-muted-foreground text-sm">
        {m.opportunities.columns.priceGap}{" "}
        <span className="font-medium text-foreground tabular-nums">{formatPercent(detail.priceGapRate)}</span>
      </p>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6">
        <MarketCard isSellSide={sellsInJapan} market="JP" snapshot={detail.japan} />
        <MarketCard isSellSide={!sellsInJapan} market="CN" snapshot={detail.china} />
      </div>
    </div>
  );
}
