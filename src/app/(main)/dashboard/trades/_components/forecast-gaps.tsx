"use client";

import Link from "next/link";

import { TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { TradeCause, TradeSummary } from "@/lib/api/types";
import { formatPercent } from "@/lib/format";
import { useI18n } from "@/lib/i18n/use-i18n";

import { DataGrid } from "../../_components/data-grid";
import { Panel } from "../../_components/panel";

/** これより少ない件数では、偶然と傾向を区別できない。 */
const ENOUGH_RECORDS = 10;

/** 予測の前提（売値・仕入値・費用）のどこが外れているか。 */
export function ForecastGaps({ summary }: { summary: TradeSummary }) {
  const { m } = useI18n();
  const t = m.trades;

  /** 表に出す 1 桁に丸めてから、上か下かを言葉にする。 */
  function describe(cause: Exclude<TradeCause, "unsold">, gap: number | null) {
    if (gap === null) return { cause, value: "—", meaning: "" };
    const percent = Math.round(gap * 1000) / 10;
    const direction = percent > 0 ? t.gapMeanings[cause].above : t.gapMeanings[cause].below;
    return {
      cause,
      value: `${percent > 0 ? "+" : ""}${percent.toFixed(1)}%`,
      meaning: percent === 0 ? t.gapMeanings.asPlanned : direction,
    };
  }

  const rows: { cause: TradeCause; value: string; meaning: string }[] = [
    describe("sellPrice", summary.sellPriceGap),
    describe("purchasePrice", summary.purchasePriceGap),
    describe("costs", summary.costsGap),
    {
      cause: "unsold",
      value: summary.unsoldRate === null ? "—" : formatPercent(summary.unsoldRate, 1),
      meaning: t.gapMeanings.unsold,
    },
  ];

  return (
    <Panel
      action={
        <Link className="underline underline-offset-4" href="/dashboard/settings">
          {t.openSettings}
        </Link>
      }
      description={t.gapDescription}
      flush
      footer={
        summary.finished < ENOUGH_RECORDS ? (
          <p className="text-pretty">{t.fewRecords(summary.finished, ENOUGH_RECORDS)}</p>
        ) : null
      }
      title={t.gapTitle}
    >
      <DataGrid>
        <TableHeader>
          <TableRow>
            <TableHead>{t.gapColumns.item}</TableHead>
            <TableHead className="text-right">{t.gapColumns.gap}</TableHead>
            <TableHead>{t.gapColumns.meaning}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map(({ cause, value, meaning }) => (
            <TableRow key={cause}>
              <TableCell className="font-medium">{t.causes[cause]}</TableCell>
              <TableCell className="text-right font-semibold tabular-nums">{value}</TableCell>
              <TableCell className="whitespace-normal text-muted-foreground">{meaning}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </DataGrid>
    </Panel>
  );
}
