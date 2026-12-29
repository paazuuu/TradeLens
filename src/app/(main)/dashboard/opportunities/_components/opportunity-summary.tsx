"use client";

import type { Opportunity } from "@/lib/api/types";
import { formatJpy, formatPercent } from "@/lib/format";
import { useI18n } from "@/lib/i18n/use-i18n";

import { StatStrip } from "../../_components/stat-strip";

function averageBy(items: Opportunity[], selector: (item: Opportunity) => number): number {
  if (items.length === 0) return 0;
  return items.reduce((sum, item) => sum + selector(item), 0) / items.length;
}

export function OpportunitySummary({ data }: { data: Opportunity[] }) {
  const { m } = useI18n();
  const s = m.opportunities.summary;

  const exportCount = data.filter((item) => item.bestDirection === "JP_TO_CN").length;

  return (
    <StatStrip
      className="lg:grid-cols-4"
      stats={[
        { label: s.total, value: data.length, hint: s.totalHint(exportCount, data.length - exportCount) },
        { label: s.avgScore, value: averageBy(data, (item) => item.score).toFixed(0), hint: s.avgScoreHint },
        { label: s.avgMargin, value: formatPercent(averageBy(data, (item) => item.marginRate)) },
        { label: s.avgProfit, value: formatJpy(Math.round(averageBy(data, (item) => item.estimatedProfit))) },
      ]}
    />
  );
}
