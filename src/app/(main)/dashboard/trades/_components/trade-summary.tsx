"use client";

import type { TradeSummary as Summary } from "@/lib/api/types";
import { formatJpy, formatJpyDifference } from "@/lib/format";
import { useI18n } from "@/lib/i18n/use-i18n";

import { StatStrip } from "../../_components/stat-strip";

/** 売り終えた分の損益と、まだ取り戻していない仕入れ。 */
export function TradeSummary({ summary }: { summary: Summary }) {
  const { m } = useI18n();
  const s = m.trades.summary;
  const settled = (yen: string) => (summary.finished > 0 ? yen : "—");

  return (
    <div className="flex flex-col gap-2">
      <StatStrip
        className="lg:grid-cols-4"
        stats={[
          { label: s.profit, value: settled(formatJpy(summary.profit)), hint: s.finishedCount(summary.finished) },
          { label: s.planned, value: settled(formatJpy(summary.plannedProfit)) },
          { label: s.difference, value: settled(formatJpyDifference(summary.profit - summary.plannedProfit)) },
          { label: s.unrecovered, value: formatJpy(summary.unrecovered), hint: s.sellingCount(summary.selling) },
        ]}
      />
      {summary.costsMissing > 0 ? (
        <p className="text-pretty text-muted-foreground text-sm">{m.trades.costsMissingNotice(summary.costsMissing)}</p>
      ) : null}
    </div>
  );
}
