"use client";

import { TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { BrandStat } from "@/lib/api/types";
import { formatCount, formatJpy, formatPercent } from "@/lib/format";
import { useI18n } from "@/lib/i18n/use-i18n";

import { DataGrid } from "../../_components/data-grid";
import { Panel } from "../../_components/panel";

/** 競合水準に応じた配色。 */
function competitionClass(level: BrandStat["competitionLevel"]): string {
  if (level === "low") return "text-green-700 dark:text-green-300";
  if (level === null) return "text-muted-foreground";
  if (level === "medium") return "text-amber-700 dark:text-amber-300";
  return "text-red-700 dark:text-red-300";
}

/** ブランド・競合分析テーブル（Phase 2、Analytics 内）。 */
export function BrandAnalysis({ brands }: { brands: BrandStat[] }) {
  const { m } = useI18n();
  const a = m.analytics;
  const competitionLabels = { low: m.common.low, medium: m.common.medium, high: m.common.high };

  return (
    <Panel flush title={a.brandTitle}>
      <DataGrid>
        <TableHeader>
          <TableRow>
            <TableHead>{a.brandColumn}</TableHead>
            <TableHead className="text-right">{a.products}</TableHead>
            <TableHead className="text-right">{a.avgScore}</TableHead>
            <TableHead className="text-right">{a.avgMargin}</TableHead>
            <TableHead className="text-right">{a.totalProfit}</TableHead>
            <TableHead className="text-right">{a.competition}</TableHead>
            <TableHead className="text-right">{a.oemShare}</TableHead>
            <TableHead className="text-right">{a.direction}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {brands.map((brand) => (
            <TableRow key={brand.brand}>
              <TableCell className="font-medium">{brand.brand}</TableCell>
              <TableCell className="text-right tabular-nums">{brand.productCount}</TableCell>
              <TableCell className="text-right tabular-nums">{brand.avgScore}</TableCell>
              <TableCell className="text-right tabular-nums">{formatPercent(brand.avgMarginRate)}</TableCell>
              <TableCell className="text-right tabular-nums">{formatJpy(brand.totalEstimatedProfit)}</TableCell>
              <TableCell className={`text-right ${competitionClass(brand.competitionLevel)}`}>
                {brand.competitionLevel ? competitionLabels[brand.competitionLevel] : "—"}
                <span className="ml-1 text-muted-foreground text-xs tabular-nums">
                  ({formatCount(brand.avgCompetitors)})
                </span>
              </TableCell>
              <TableCell className="text-right tabular-nums">{formatPercent(brand.oemShare)}</TableCell>
              <TableCell className="text-right">
                {brand.dominantDirection ? m.labels.directionShort[brand.dominantDirection] : "—"}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </DataGrid>
    </Panel>
  );
}
