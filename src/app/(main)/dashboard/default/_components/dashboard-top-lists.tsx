"use client";

import type { ReactNode } from "react";

import Link from "next/link";

import type { SeasonalOpportunity, TopListItem } from "@/lib/api/types";
import { formatPercent } from "@/lib/format";
import { useI18n } from "@/lib/i18n/use-i18n";

import { Panel } from "../../_components/panel";

interface Row {
  id: string;
  name: string;
  note: string;
  value: ReactNode;
}

function TopList({ title, rows }: { title: string; rows: Row[] }) {
  return (
    <Panel flush title={title}>
      <ol className="divide-y">
        {rows.map((row) => (
          <li key={row.id}>
            <Link
              className="flex items-center gap-3 px-3 py-1.5 outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
              href={`/dashboard/products/${row.id}`}
            >
              <span className="w-10 shrink-0 text-muted-foreground text-xs">{row.note}</span>
              <span className="min-w-0 flex-1 truncate">{row.name}</span>
              <span className="shrink-0 tabular-nums">{row.value}</span>
            </Link>
          </li>
        ))}
      </ol>
    </Panel>
  );
}

export function DashboardTopLists({
  priceGap,
  margin,
  demand,
  seasonal,
}: {
  priceGap: TopListItem[];
  margin: TopListItem[];
  demand: TopListItem[];
  seasonal: SeasonalOpportunity[];
}) {
  const { m } = useI18n();
  const toRows = (items: TopListItem[], format: (value: number) => string): Row[] =>
    items.map((item) => ({
      id: item.id,
      name: item.name,
      note: m.labels.directionShort[item.direction],
      value: format(item.value),
    }));

  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
      <TopList rows={toRows(priceGap, formatPercent)} title={m.dashboard.topPriceGap} />
      <TopList rows={toRows(margin, formatPercent)} title={m.dashboard.topMargin} />
      <TopList rows={toRows(demand, String)} title={m.dashboard.topDemand} />
      <TopList
        rows={seasonal.map((item) => ({
          id: item.id,
          name: item.name,
          note: m.labels.season[item.season],
          value: m.seasonal.daysToPeak(item.daysToPeak),
        }))}
        title={m.dashboard.topSeasonal}
      />
    </div>
  );
}
