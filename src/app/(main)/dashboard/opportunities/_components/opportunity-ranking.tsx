"use client";

import * as React from "react";

import { type ColumnFiltersState, type PaginationState, type SortingState, useTable } from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";

import { Button } from "@/components/ui/button";
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { Opportunity, TradeDirection } from "@/lib/api/types";
import { dataTableFeatures } from "@/lib/data-table-features";
import { useI18n } from "@/lib/i18n/use-i18n";
import { cn } from "@/lib/utils";

import { DataGrid } from "../../_components/data-grid";
import { Panel } from "../../_components/panel";
import { getOpportunityColumns, NUMERIC_COLUMNS } from "./columns";

type SortDirection = false | "asc" | "desc";

function ariaSort(direction: SortDirection): "ascending" | "descending" | "none" {
  if (direction === "asc") return "ascending";
  return direction === "desc" ? "descending" : "none";
}

function SortIcon({ direction }: { direction: SortDirection }) {
  if (direction === "asc") return <ArrowUp aria-hidden className="size-3" />;
  if (direction === "desc") return <ArrowDown aria-hidden className="size-3" />;
  return <ArrowUpDown aria-hidden className="size-3 text-muted-foreground" />;
}

type RankingTitle = "ranking" | "products" | "matches";

export function OpportunityRanking({ data, title }: { data: Opportunity[]; title: RankingTitle }) {
  const { m } = useI18n();
  const columns = React.useMemo(() => getOpportunityColumns(m), [m]);

  const titles: Record<RankingTitle, string> = {
    ranking: m.opportunities.rankingTitle,
    products: m.pageHeaders.products.title,
    matches: m.research.matchesTitle,
  };

  const directionFilters: { value: "All" | TradeDirection; label: string }[] = [
    { value: "All", label: m.common.all },
    { value: "JP_TO_CN", label: m.labels.direction.JP_TO_CN },
    { value: "CN_TO_JP", label: m.labels.direction.CN_TO_JP },
  ];

  const [sorting, setSorting] = React.useState<SortingState>([{ id: "score", desc: true }]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([]);
  const [pagination, setPagination] = React.useState<PaginationState>({ pageIndex: 0, pageSize: 10 });

  const table = useTable({
    features: dataTableFeatures,
    data,
    columns,
    state: { sorting, columnFilters, pagination },
    getRowId: (row) => row.id,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onPaginationChange: setPagination,
  });

  const activeDirection =
    (table.getColumn("bestDirection")?.getFilterValue() as "All" | TradeDirection | undefined) ?? "All";
  const visibleCount = table.getFilteredRowModel().rows.length;

  return (
    <Panel
      flush
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          <p className="text-muted-foreground text-xs">{m.opportunities.showingCount(visibleCount)}</p>
          {table.getPageCount() > 1 ? (
            <div className="flex items-center gap-2">
              <Button
                disabled={!table.getCanPreviousPage()}
                onClick={() => table.previousPage()}
                size="sm"
                variant="outline"
              >
                {m.opportunities.previousPage}
              </Button>
              <span className="text-muted-foreground text-xs tabular-nums">
                {pagination.pageIndex + 1} / {table.getPageCount()}
              </span>
              <Button disabled={!table.getCanNextPage()} onClick={() => table.nextPage()} size="sm" variant="outline">
                {m.opportunities.nextPage}
              </Button>
            </div>
          ) : null}
        </div>
      }
      title={titles[title]}
    >
      <div className="border-b px-3 py-2">
        <ToggleGroup
          aria-label={m.opportunities.columns.direction}
          className="**:data-[state=on]:bg-accent **:data-[state=on]:text-accent-foreground"
          onValueChange={(value) => {
            if (!value) return;
            table.getColumn("bestDirection")?.setFilterValue(value === "All" ? undefined : value);
            table.setPageIndex(0);
          }}
          size="sm"
          spacing={0}
          type="single"
          value={activeDirection}
          variant="outline"
        >
          {directionFilters.map((filter) => (
            <ToggleGroupItem key={filter.value} value={filter.value}>
              {filter.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      <DataGrid>
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map((header) => {
                const isNumeric = NUMERIC_COLUMNS.has(header.column.id);
                return (
                  <TableHead
                    aria-sort={header.column.getCanSort() ? ariaSort(header.column.getIsSorted()) : undefined}
                    className={cn(isNumeric && "text-right")}
                    colSpan={header.colSpan}
                    key={header.id}
                  >
                    {header.column.getCanSort() ? (
                      <button
                        className={cn(
                          "flex h-full w-full cursor-pointer items-center gap-1 outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          isNumeric && "justify-end",
                        )}
                        onClick={header.column.getToggleSortingHandler()}
                        type="button"
                      >
                        <table.FlexRender header={header} />
                        <SortIcon direction={header.column.getIsSorted()} />
                      </button>
                    ) : (
                      <table.FlexRender header={header} />
                    )}
                  </TableHead>
                );
              })}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.length ? (
            table.getRowModel().rows.map((row) => (
              <TableRow key={row.id}>
                {row.getVisibleCells().map((cell) => (
                  <TableCell
                    className={cn(
                      NUMERIC_COLUMNS.has(cell.column.id) && "text-right tabular-nums",
                      cell.column.id === "name" && "max-sm:min-w-36 max-sm:whitespace-normal",
                    )}
                    key={cell.id}
                  >
                    <table.FlexRender cell={cell} />
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell className="h-24 text-center" colSpan={table.getVisibleLeafColumns().length}>
                {m.opportunities.empty}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </DataGrid>
    </Panel>
  );
}
