"use client";

import * as React from "react";

import Link from "next/link";

import { Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Trade } from "@/lib/api/types";
import { formatCount, formatJpy, formatJpyDifference } from "@/lib/format";
import { useI18n } from "@/lib/i18n/use-i18n";
import { type Currency, tradeCurrencies } from "@/lib/trades";
import { cn } from "@/lib/utils";
import { deleteTrade } from "@/server/actions";

import { ChinaPrice } from "../../_components/china-price";
import { DataGrid } from "../../_components/data-grid";
import { DirectionLabel } from "../../_components/direction-label";
import { useReturnFocus } from "./use-return-focus";

interface TradeTableProps {
  trades: Trade[];
  canEdit: boolean;
  onEdit: (trade: Trade) => void;
}

function Money({ amount, currency, rate }: { amount: number; currency: Currency; rate: number }) {
  return currency === "CNY" ? <ChinaPrice cny={amount} yen={amount * rate} /> : formatJpy(amount);
}

function Hint({ children }: { children: React.ReactNode }) {
  return <span className="block font-normal text-muted-foreground text-xs">{children}</span>;
}

export function TradeTable({ trades, canEdit, onEdit }: TradeTableProps) {
  const { m } = useI18n();
  const t = m.trades;
  const c = t.columns;
  const [removing, setRemoving] = React.useState<Trade | null>(null);
  const [isPending, startTransition] = React.useTransition();
  const returnFocus = useReturnFocus();

  function remove(trade: Trade) {
    startTransition(async () => {
      const result = await deleteTrade(trade.id);
      if (!result.ok) toast.error(m.errors[result.error]);
    });
  }

  return (
    <>
      <DataGrid>
        <TableHeader>
          <TableRow>
            <TableHead>{c.purchasedOn}</TableHead>
            <TableHead>{c.product}</TableHead>
            <TableHead>{c.status}</TableHead>
            <TableHead className="text-right">{c.sold}</TableHead>
            <TableHead className="text-right">{c.unitCost}</TableHead>
            <TableHead className="text-right">{c.sales}</TableHead>
            <TableHead className="text-right">{c.costs}</TableHead>
            <TableHead className="text-right">{c.profit}</TableHead>
            <TableHead className="text-right">{c.planned}</TableHead>
            <TableHead className="text-right">{c.difference}</TableHead>
            {canEdit ? (
              <TableHead>
                <span className="sr-only">{t.actions}</span>
              </TableHead>
            ) : null}
          </TableRow>
        </TableHeader>
        <TableBody>
          {trades.map((trade) => {
            const { result, plan } = trade;
            const currency = tradeCurrencies(trade.direction);
            const profit = result?.profit ?? trade.balance;
            return (
              <TableRow key={trade.id}>
                <TableCell className="tabular-nums">{trade.purchasedOn}</TableCell>
                <TableCell className="min-w-44 whitespace-normal font-medium">
                  <Link className="hover:underline" href={`/dashboard/products/${trade.productId}`}>
                    {trade.productName}
                  </Link>
                  <span className="block font-normal text-xs">
                    <DirectionLabel direction={trade.direction} label={m.labels.directionShort[trade.direction]} />
                  </span>
                  {trade.note ? <Hint>{trade.note}</Hint> : null}
                </TableCell>
                <TableCell>{t.status[trade.status]}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatCount(trade.soldQuantity)} / {formatCount(trade.quantity)}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  <Money amount={trade.unitCost} currency={currency.purchase} rate={trade.exchangeRate} />
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  <Money amount={trade.salesTotal} currency={currency.sales} rate={trade.exchangeRate} />
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {trade.costsTotal === null ? t.notEntered : formatJpy(trade.costsTotal)}
                </TableCell>
                <TableCell
                  className={cn(
                    "text-right tabular-nums",
                    result ? "font-semibold" : "text-muted-foreground",
                    result && profit < 0 && "text-destructive",
                  )}
                >
                  {formatJpy(profit)}
                  {result ? null : <Hint>{trade.costsTotal === null ? t.beforeCosts : t.soFar}</Hint>}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatJpy(plan.profit * trade.quantity)}
                  <Hint>{t.plannedHint(plan.score, m.buyCheck.verdict[plan.verdict])}</Hint>
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {result ? formatJpyDifference(result.difference) : "—"}
                  {result?.mainCause ? (
                    <Hint>
                      {t.causes[result.mainCause]} {formatJpyDifference(result.effects[result.mainCause])}
                    </Hint>
                  ) : null}
                </TableCell>
                {canEdit ? (
                  <TableCell className="w-px">
                    <span className="flex">
                      <Button
                        aria-label={`${t.edit}: ${trade.productName} ${trade.purchasedOn}`}
                        onClick={() => onEdit(trade)}
                        size="icon-sm"
                        variant="ghost"
                      >
                        <Pencil />
                      </Button>
                      <Button
                        aria-label={`${t.remove}: ${trade.productName} ${trade.purchasedOn}`}
                        disabled={isPending}
                        onClick={() => setRemoving(trade)}
                        size="icon-sm"
                        variant="ghost"
                      >
                        <Trash2 />
                      </Button>
                    </span>
                  </TableCell>
                ) : null}
              </TableRow>
            );
          })}
        </TableBody>
      </DataGrid>
      <AlertDialog onOpenChange={(open) => (open ? null : setRemoving(null))} open={removing !== null}>
        {removing ? (
          <AlertDialogContent {...returnFocus}>
            <AlertDialogHeader>
              <AlertDialogTitle>{t.removeTitle}</AlertDialogTitle>
              <AlertDialogDescription>
                {t.removeDescription(removing.productName, removing.purchasedOn)}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t.cancel}</AlertDialogCancel>
              <AlertDialogAction onClick={() => remove(removing)} variant="destructive">
                {t.remove}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        ) : null}
      </AlertDialog>
    </>
  );
}
