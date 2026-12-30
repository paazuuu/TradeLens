"use client";

import { TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { TradeSummary } from "@/lib/api/types";
import { formatJpy } from "@/lib/format";
import { useI18n } from "@/lib/i18n/use-i18n";

import { BuyVerdictLabel } from "../../_components/buy-verdict";
import { DataGrid } from "../../_components/data-grid";
import { Panel } from "../../_components/panel";

/** 仕入れ判定が当たっていたか。 */
export function VerdictResults({ results }: { results: TradeSummary["byVerdict"] }) {
  const { m } = useI18n();
  const c = m.trades.verdictColumns;

  return (
    <Panel flush title={m.trades.verdictTitle}>
      <DataGrid>
        <TableHeader>
          <TableRow>
            <TableHead>{c.verdict}</TableHead>
            <TableHead className="text-right">{c.trades}</TableHead>
            <TableHead className="text-right">{c.profitable}</TableHead>
            <TableHead className="text-right">{c.planned}</TableHead>
            <TableHead className="text-right">{c.profit}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {results.map((row) => (
            <TableRow key={row.verdict}>
              <TableCell>
                <BuyVerdictLabel verdict={row.verdict} />
              </TableCell>
              <TableCell className="text-right tabular-nums">{row.trades}</TableCell>
              <TableCell className="text-right tabular-nums">{row.trades > 0 ? row.profitable : "—"}</TableCell>
              <TableCell className="text-right tabular-nums">
                {row.trades > 0 ? formatJpy(row.plannedProfit) : "—"}
              </TableCell>
              <TableCell className="text-right font-semibold tabular-nums">
                {row.trades > 0 ? formatJpy(row.profit) : "—"}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </DataGrid>
    </Panel>
  );
}
