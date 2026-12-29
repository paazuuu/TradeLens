"use client";

import Link from "next/link";

import { TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { SimilarProduct } from "@/lib/api/types";
import { formatJpy } from "@/lib/format";
import { useI18n } from "@/lib/i18n/use-i18n";

import { DataGrid } from "../../../_components/data-grid";
import { DirectionLabel } from "../../../_components/direction-label";
import { Panel } from "../../../_components/panel";

/** 類似・代替候補（Phase 2、UI-005 内）。 */
export function SimilarProducts({ items }: { items: SimilarProduct[] }) {
  const { m } = useI18n();
  const c = m.opportunities.columns;

  if (items.length === 0) {
    return (
      <Panel title={m.similar.title}>
        <p className="text-muted-foreground">{m.similar.empty}</p>
      </Panel>
    );
  }

  return (
    <Panel description={m.similar.description} flush title={m.similar.title}>
      <DataGrid>
        <TableHeader>
          <TableRow>
            <TableHead>{c.product}</TableHead>
            <TableHead>{m.markets.subCategory}</TableHead>
            <TableHead>{m.analytics.brandColumn}</TableHead>
            <TableHead className="text-right">{m.similar.similarity}</TableHead>
            <TableHead className="text-right">{c.score}</TableHead>
            <TableHead>{c.direction}</TableHead>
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
              <TableCell>{item.subCategory}</TableCell>
              <TableCell>{item.brand}</TableCell>
              <TableCell className="text-right tabular-nums">{item.similarity}%</TableCell>
              <TableCell className="text-right font-semibold tabular-nums">{item.score}</TableCell>
              <TableCell>
                <DirectionLabel direction={item.bestDirection} label={m.labels.directionShort[item.bestDirection]} />
              </TableCell>
              <TableCell className="text-right tabular-nums">{formatJpy(item.estimatedProfit)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </DataGrid>
    </Panel>
  );
}
