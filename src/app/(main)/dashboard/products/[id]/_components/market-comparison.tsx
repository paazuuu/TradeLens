"use client";

import type { ReactNode } from "react";

import { TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { MarketSnapshot, ProductDetail } from "@/lib/api/types";
import { formatCount, formatDate, formatJpy } from "@/lib/format";
import { useI18n } from "@/lib/i18n/use-i18n";

import { ChinaPrice } from "../../../_components/china-price";
import { DataGrid } from "../../../_components/data-grid";
import { Panel } from "../../../_components/panel";

function Source({ snapshot }: { snapshot: MarketSnapshot }) {
  if (!snapshot.source) return "—";
  return (
    <span className="flex flex-col items-end">
      {snapshot.sourceUrl ? (
        <a
          className="break-words underline underline-offset-4"
          href={snapshot.sourceUrl}
          rel="noreferrer"
          target="_blank"
        >
          {snapshot.source}
        </a>
      ) : (
        <span className="break-words">{snapshot.source}</span>
      )}
      {snapshot.checkedAt ? (
        <span className="text-muted-foreground text-xs tabular-nums">{formatDate(snapshot.checkedAt)}</span>
      ) : null}
    </span>
  );
}

/** 日中の数値を同じ行に並べて比べる。 */
export function MarketComparison({ detail }: { detail: ProductDetail }) {
  const { m } = useI18n();
  const p = m.productDetail;
  const { japan, china } = detail;
  const sellsInJapan = detail.bestDirection === "CN_TO_JP";
  const demand = (index: number | null) => (index === null ? "—" : `${index}/100`);

  const rows: { label: string; japan: ReactNode; china: ReactNode }[] = [
    {
      label: p.salesPrice,
      japan: formatJpy(japan.price),
      china: <ChinaPrice cny={china.originalCny} yen={china.price} />,
    },
    { label: p.competitors, japan: formatCount(japan.competitors), china: formatCount(china.competitors) },
    { label: p.demand, japan: demand(japan.demandIndex), china: demand(china.demandIndex) },
    { label: p.reviews, japan: formatCount(japan.reviewCount), china: formatCount(china.reviewCount) },
    ...(japan.source || china.source
      ? [{ label: p.priceSource, japan: <Source snapshot={japan} />, china: <Source snapshot={china} /> }]
      : []),
  ];

  return (
    <Panel flush title={p.marketsTitle}>
      <DataGrid className="table-fixed">
        <TableHeader>
          <TableRow>
            <TableHead className="w-1/4">{p.item}</TableHead>
            <TableHead className="text-right">
              {p.japanMarket}（{sellsInJapan ? p.sellSide : p.buySide}）
            </TableHead>
            <TableHead className="text-right">
              {p.chinaMarket}（{sellsInJapan ? p.buySide : p.sellSide}）
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.label}>
              <TableCell className="whitespace-normal text-muted-foreground">{row.label}</TableCell>
              <TableCell className="whitespace-normal text-right tabular-nums">{row.japan}</TableCell>
              <TableCell className="whitespace-normal text-right tabular-nums">{row.china}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </DataGrid>
    </Panel>
  );
}
