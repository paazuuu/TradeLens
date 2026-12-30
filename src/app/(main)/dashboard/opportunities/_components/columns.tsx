import Link from "next/link";

import type { ColumnDef } from "@tanstack/react-table";

import type { BuyVerdict, Opportunity } from "@/lib/api/types";
import type { DataTableFeatures } from "@/lib/data-table-features";
import { formatJpy, formatPercent } from "@/lib/format";
import type { Messages } from "@/lib/i18n/messages";
import { cn } from "@/lib/utils";

import { BuyVerdictLabel } from "../../_components/buy-verdict";
import { ChinaPrice } from "../../_components/china-price";
import { DirectionLabel } from "../../_components/direction-label";

/** 並べ替えの順。すぐ動けるものを上にする。 */
const VERDICT_ORDER: Record<BuyVerdict, number> = { clear: 2, verify: 1, skip: 0 };

/** 右寄せにする数値の列。 */
export const NUMERIC_COLUMNS: ReadonlySet<string> = new Set([
  "rank",
  "score",
  "japanPrice",
  "chinaPrice",
  "priceGapRate",
  "estimatedProfit",
  "marginRate",
]);

/** 有望とみなすスコア。バックエンドの PROMISING_SCORE と同じ。 */
const PROMISING_SCORE = 60;

/** ロケール文言に依存するため、列定義はメッセージ辞書を受け取るファクトリで生成する。 */
export function getOpportunityColumns(m: Messages): ColumnDef<DataTableFeatures, Opportunity>[] {
  const c = m.opportunities.columns;

  return [
    {
      id: "rank",
      header: "#",
      cell: ({ row, table }) => (
        <span className="text-muted-foreground">
          {table.getSortedRowModel().rows.findIndex((r) => r.id === row.id) + 1}
        </span>
      ),
      enableSorting: false,
      enableHiding: false,
    },
    {
      accessorKey: "name",
      header: c.product,
      cell: ({ row }) => (
        <Link className="flex flex-col hover:underline" href={`/dashboard/products/${row.original.id}`}>
          <span className="font-medium">{row.original.name}</span>
          <span className="text-muted-foreground text-xs">
            {row.original.brand} ・ {row.original.subCategory}
            {row.original.isDemo ? ` ・ ${m.demo.badge}` : null}
          </span>
        </Link>
      ),
      enableHiding: false,
    },
    {
      accessorKey: "score",
      header: c.score,
      cell: ({ row }) => (
        <span
          className={cn("font-semibold", row.original.score >= PROMISING_SCORE && "text-green-700 dark:text-green-300")}
        >
          {row.original.score}
        </span>
      ),
    },
    {
      id: "verdict",
      accessorFn: (row) => VERDICT_ORDER[row.buyCheck.verdict],
      header: m.buyCheck.column,
      cell: ({ row }) => <BuyVerdictLabel check={row.original.buyCheck} showConcern />,
    },
    {
      accessorKey: "bestDirection",
      header: c.direction,
      cell: ({ row }) => (
        <DirectionLabel
          direction={row.original.bestDirection}
          label={m.labels.directionShort[row.original.bestDirection]}
        />
      ),
      filterFn: (row, _columnId, value) => value === "All" || row.original.bestDirection === value,
    },
    {
      accessorKey: "estimatedProfit",
      header: c.profit,
      cell: ({ row }) => formatJpy(row.original.estimatedProfit),
    },
    {
      accessorKey: "marginRate",
      header: c.margin,
      cell: ({ row }) => formatPercent(row.original.marginRate),
    },
    {
      accessorKey: "japanPrice",
      header: c.japanPrice,
      cell: ({ row }) => formatJpy(row.original.japanPrice),
    },
    {
      accessorKey: "chinaPrice",
      header: c.chinaPrice,
      cell: ({ row }) => <ChinaPrice cny={row.original.chinaPriceCny} yen={row.original.chinaPrice} />,
    },
    {
      accessorKey: "priceGapRate",
      header: c.priceGap,
      cell: ({ row }) => formatPercent(row.original.priceGapRate),
    },
    {
      accessorKey: "seasonality",
      header: c.season,
      cell: ({ row }) => m.labels.season[row.original.seasonality],
    },
    {
      accessorKey: "matchConfidence",
      header: c.match,
      cell: ({ row }) => (
        <div className="flex flex-col">
          <span>{m.labels.matchType[row.original.matchType]}</span>
          {row.original.matchConfidence === null ? null : (
            <span className="text-muted-foreground text-xs tabular-nums">
              {c.confidence(row.original.matchConfidence)}
            </span>
          )}
        </div>
      ),
      enableSorting: false,
    },
  ];
}
