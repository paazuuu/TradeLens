"use client";

import Link from "next/link";

import { SunSnow } from "lucide-react";

import { TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { SeasonalOpportunity } from "@/lib/api/types";
import { formatJpy } from "@/lib/format";
import { useI18n } from "@/lib/i18n/use-i18n";

import { DataGrid } from "../../_components/data-grid";
import { DirectionLabel } from "../../_components/direction-label";
import { Panel } from "../../_components/panel";
import { StateMessage } from "../../_components/state-message";

const URGENCY_CLASS: Record<SeasonalOpportunity["urgency"], string> = {
  hot: "font-semibold text-destructive",
  soon: "text-yellow-700 dark:text-yellow-300",
  watch: "",
  later: "text-muted-foreground",
};

export function SeasonalList({ items }: { items: SeasonalOpportunity[] }) {
  const { m } = useI18n();
  const c = m.opportunities.columns;
  const s = m.seasonal;

  if (items.length === 0) return <StateMessage icon={SunSnow} title={s.empty} />;

  return (
    <Panel flush title={s.listTitle}>
      <DataGrid>
        <TableHeader>
          <TableRow>
            <TableHead>{c.product}</TableHead>
            <TableHead>{c.season}</TableHead>
            <TableHead>{c.direction}</TableHead>
            <TableHead className="text-right">{s.recommendedBuy}</TableHead>
            <TableHead className="text-right">{s.peak}</TableHead>
            <TableHead className="text-right">{s.untilPeak}</TableHead>
            <TableHead className="text-right">{c.score}</TableHead>
            <TableHead className="text-right">{c.profit}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item) => (
            <TableRow key={item.id}>
              <TableCell className="font-medium max-sm:min-w-36 max-sm:whitespace-normal">
                <Link className="hover:underline" href={`/dashboard/products/${item.id}`}>
                  {item.name}
                </Link>
              </TableCell>
              <TableCell>{m.labels.season[item.season]}</TableCell>
              <TableCell>
                <DirectionLabel direction={item.bestDirection} label={m.labels.directionShort[item.bestDirection]} />
              </TableCell>
              <TableCell className="text-right tabular-nums">{s.monthLabel(item.recommendedBuyMonth)}</TableCell>
              <TableCell className="text-right tabular-nums">{s.monthLabel(item.peakMonth)}</TableCell>
              <TableCell className="text-right tabular-nums">
                <span className={URGENCY_CLASS[item.urgency]}>{s.days(item.daysToPeak)}</span>
              </TableCell>
              <TableCell className="text-right font-semibold tabular-nums">{item.currentScore}</TableCell>
              <TableCell className="text-right tabular-nums">{formatJpy(item.estimatedProfit)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </DataGrid>
    </Panel>
  );
}
