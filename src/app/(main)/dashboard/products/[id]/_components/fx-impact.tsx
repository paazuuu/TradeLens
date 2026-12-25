"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { ProductDetail } from "@/lib/api/types";
import { describeRate } from "@/lib/exchange-rate";
import { formatJpy, formatPercent } from "@/lib/format";
import type { Messages } from "@/lib/i18n/messages";
import { useI18n } from "@/lib/i18n/use-i18n";
import { cn } from "@/lib/utils";

/** 損益が逆転するレートを、今の損益と商流の向きに合わせて言葉にする。 */
function breakEvenText({ bestDirection, breakEvenExchangeRate, economics }: ProductDetail, fx: Messages["fx"]): string {
  if (breakEvenExchangeRate === null) return fx.neverFlips;
  const rate = fx.yen(breakEvenExchangeRate);
  const buysInChina = bestDirection === "CN_TO_JP";
  if (economics.estimatedProfit > 0) return buysInChina ? fx.lossAbove(rate) : fx.lossBelow(rate);
  return buysInChina ? fx.profitBelow(rate) : fx.profitAbove(rate);
}

/** 人民元の価格はそのままで、為替だけが動いたときの利益。 */
export function FxImpact({ detail }: { detail: ProductDetail }) {
  const { m } = useI18n();
  const { fx } = m;
  if (detail.fxScenarios.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{fx.title}</CardTitle>
        <CardDescription>
          {fx.current}: {describeRate(detail.exchangeRate, m)}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{fx.change}</TableHead>
              <TableHead className="text-right">{fx.oneYuan}</TableHead>
              <TableHead className="text-right">{m.productDetail.estimatedProfit}</TableHead>
              <TableHead className="text-right">{m.productDetail.margin}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {detail.fxScenarios.map((scenario) => (
              <TableRow
                className={cn(scenario.changeRate === 0 && "bg-muted/50 font-medium")}
                key={scenario.changeRate}
              >
                <TableCell>{fx.changeLabel(Math.round(scenario.changeRate * 100))}</TableCell>
                <TableCell className="text-right tabular-nums">{fx.yen(scenario.exchangeRate)}</TableCell>
                <TableCell
                  className={cn("text-right tabular-nums", scenario.estimatedProfit < 0 && "text-destructive")}
                >
                  {formatJpy(scenario.estimatedProfit)}
                </TableCell>
                <TableCell className="text-right tabular-nums">{formatPercent(scenario.marginRate)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <p className="text-muted-foreground text-sm">{breakEvenText(detail, fx)}</p>
      </CardContent>
    </Card>
  );
}
