"use client";

import { TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { MarketComparisonRow } from "@/lib/api/types";
import { formatCount, formatJpy } from "@/lib/format";
import { useI18n } from "@/lib/i18n/use-i18n";

import { ChinaPrice } from "../../_components/china-price";
import { DataGrid } from "../../_components/data-grid";
import { DirectionLabel } from "../../_components/direction-label";
import { Panel } from "../../_components/panel";

export function MarketComparisonTable({ rows }: { rows: MarketComparisonRow[] }) {
  const { m } = useI18n();
  const japan = m.labels.market.JP;
  const china = m.labels.market.CN;

  return (
    <Panel flush title={m.markets.comparisonTitle}>
      <DataGrid>
        <TableHeader>
          <TableRow>
            <TableHead rowSpan={2}>{m.markets.subCategory}</TableHead>
            <TableHead className="text-right" rowSpan={2}>
              {m.markets.products}
            </TableHead>
            <TableHead className="text-right" rowSpan={2}>
              {m.analytics.avgScore}
            </TableHead>
            <TableHead rowSpan={2}>{m.opportunities.columns.direction}</TableHead>
            <TableHead className="border-b text-center" colSpan={2} scope="colgroup">
              {m.markets.avgPrice}
            </TableHead>
            <TableHead className="border-b text-center" colSpan={2} scope="colgroup">
              {m.productDetail.competitors}
            </TableHead>
            <TableHead className="border-b text-center" colSpan={2} scope="colgroup">
              {m.productDetail.demand}
            </TableHead>
          </TableRow>
          <TableRow>
            {["price", "competitors", "demand"].flatMap((group) => [
              <TableHead className="text-right" key={`${group}-jp`}>
                {japan}
              </TableHead>,
              <TableHead className="text-right" key={`${group}-cn`}>
                {china}
              </TableHead>,
            ])}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.subCategory}>
              <TableCell className="font-medium">{row.subCategory}</TableCell>
              <TableCell className="text-right tabular-nums">{row.productCount}</TableCell>
              <TableCell className="text-right font-semibold tabular-nums">{row.avgScore}</TableCell>
              <TableCell>
                {row.dominantDirection ? (
                  <DirectionLabel
                    direction={row.dominantDirection}
                    label={m.labels.directionShort[row.dominantDirection]}
                  />
                ) : (
                  m.markets.bidirectional
                )}
              </TableCell>
              <TableCell className="text-right tabular-nums">{formatJpy(row.japan.avgPrice)}</TableCell>
              <TableCell className="text-right tabular-nums">
                <ChinaPrice cny={row.china.avgPriceCny} yen={row.china.avgPrice} />
              </TableCell>
              <TableCell className="text-right tabular-nums">{formatCount(row.japan.avgCompetitors)}</TableCell>
              <TableCell className="text-right tabular-nums">{formatCount(row.china.avgCompetitors)}</TableCell>
              <TableCell className="text-right tabular-nums">{formatCount(row.japan.avgDemand)}</TableCell>
              <TableCell className="text-right tabular-nums">{formatCount(row.china.avgDemand)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </DataGrid>
    </Panel>
  );
}
