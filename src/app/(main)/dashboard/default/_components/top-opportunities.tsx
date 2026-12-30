"use client";

import Link from "next/link";

import { TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { TopOpportunity } from "@/lib/api/types";
import { formatJpy, formatPercent } from "@/lib/format";
import { useI18n } from "@/lib/i18n/use-i18n";

import { BuyVerdictLabel } from "../../_components/buy-verdict";
import { DataGrid } from "../../_components/data-grid";
import { DirectionLabel } from "../../_components/direction-label";
import { Panel } from "../../_components/panel";

export function TopOpportunities({ items }: { items: TopOpportunity[] }) {
  const { m } = useI18n();
  const c = m.opportunities.columns;

  return (
    <Panel
      action={
        <Link className="underline underline-offset-4" href="/dashboard/opportunities">
          {m.dashboard.viewAll}
        </Link>
      }
      flush
      title={m.dashboard.topOpportunities}
    >
      <DataGrid>
        <TableHeader>
          <TableRow>
            <TableHead className="w-10 text-right">#</TableHead>
            <TableHead>{c.product}</TableHead>
            <TableHead className="text-right">{c.score}</TableHead>
            <TableHead>{m.buyCheck.column}</TableHead>
            <TableHead>{c.direction}</TableHead>
            <TableHead className="text-right">{c.profit}</TableHead>
            <TableHead className="text-right">{c.margin}</TableHead>
            <TableHead>{m.dashboard.topReason}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item, index) => (
            <TableRow key={item.id}>
              <TableCell className="text-right text-muted-foreground tabular-nums">{index + 1}</TableCell>
              <TableCell className="font-medium max-sm:min-w-36 max-sm:whitespace-normal">
                <Link className="hover:underline" href={`/dashboard/products/${item.id}`}>
                  {item.name}
                </Link>
              </TableCell>
              <TableCell className="text-right font-semibold tabular-nums">{item.score}</TableCell>
              <TableCell>
                <BuyVerdictLabel check={item.buyCheck} showConcern />
              </TableCell>
              <TableCell>
                <DirectionLabel direction={item.bestDirection} label={m.labels.directionShort[item.bestDirection]} />
              </TableCell>
              <TableCell className="text-right tabular-nums">{formatJpy(item.estimatedProfit)}</TableCell>
              <TableCell className="text-right tabular-nums">{formatPercent(item.marginRate)}</TableCell>
              <TableCell>{item.topReason ? m.reasons[item.topReason] : "—"}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </DataGrid>
    </Panel>
  );
}
