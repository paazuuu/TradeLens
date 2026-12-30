"use client";

import type { DashboardKpis } from "@/lib/api/types";
import { formatPercent } from "@/lib/format";
import { useI18n } from "@/lib/i18n/use-i18n";

import { StatStrip } from "../../_components/stat-strip";

export function CrossBorderKpis({ kpis }: { kpis: DashboardKpis }) {
  const { m } = useI18n();
  const k = m.dashboard.kpi;

  return (
    <StatStrip
      className="sm:grid-cols-3 xl:grid-cols-6"
      stats={[
        { label: k.totalProducts, value: kpis.totalProducts.toLocaleString() },
        {
          label: k.promising,
          value: kpis.promising.toLocaleString(),
          hint: kpis.promisingToVerify > 0 ? k.toVerify(kpis.promisingToVerify) : undefined,
        },
        { label: k.avgMargin, value: formatPercent(kpis.avgMargin) },
        { label: k.jpToCn, value: kpis.jpToCn.toLocaleString() },
        { label: k.cnToJp, value: kpis.cnToJp.toLocaleString() },
        { label: k.seasonal, value: kpis.seasonal.toLocaleString() },
      ]}
    />
  );
}
