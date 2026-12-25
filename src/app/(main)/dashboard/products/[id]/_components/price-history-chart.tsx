"use client";

import { ChartLine } from "lucide-react";
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";

import { Badge } from "@/components/ui/badge";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  type ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import type { PriceHistory } from "@/lib/api/types";
import { formatCny, formatJpy } from "@/lib/format";
import { useI18n } from "@/lib/i18n/use-i18n";

import { StateMessage } from "../../../_components/state-message";
import { ChartValue } from "./chart-value";
import { MARKET_COLORS } from "./market-colors";

/** 日中の価格を同じ月でそろえる。片方しかない月は、もう片方を欠測（null）のまま残す。 */
function mergeByMonth(history: PriceHistory) {
  const japan = new Map(history.japan.map((point) => [point.date, point.price]));
  const china = new Map(history.china.map((point) => [point.date, point]));
  return [...new Set([...japan.keys(), ...china.keys()])].sort().map((date) => ({
    date,
    japan: japan.get(date) ?? null,
    china: china.get(date)?.price ?? null,
    chinaCny: china.get(date)?.priceCny ?? null,
  }));
}

export function PriceHistoryChart({ history }: { history: PriceHistory }) {
  const { m } = useI18n();
  const f = m.forecast;
  const rows = mergeByMonth(history);
  const config = {
    japan: { label: f.japanPrice, theme: MARKET_COLORS.JP },
    china: { label: f.chinaPrice, theme: MARKET_COLORS.CN },
  } satisfies ChartConfig;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{f.historyTitle}</CardTitle>
        <CardDescription>
          {f.historyDescription(rows.length)}
          {history.synthetic ? ` ${m.demo.syntheticSeries}` : null}
        </CardDescription>
        {history.synthetic ? (
          <CardAction>
            <Badge variant="outline">{m.demo.badge}</Badge>
          </CardAction>
        ) : null}
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <StateMessage icon={ChartLine} title={f.historyEmpty} />
        ) : (
          <ChartContainer className="h-64 w-full" config={config}>
            <LineChart accessibilityLayer data={rows} margin={{ top: 8, right: 12 }}>
              <CartesianGrid vertical={false} />
              <XAxis
                axisLine={false}
                dataKey="date"
                tickFormatter={(date: string) => m.seasonal.monthLabel(Number(date.slice(5, 7)))}
                tickLine={false}
                tickMargin={8}
              />
              <YAxis axisLine={false} tickFormatter={formatJpy} tickLine={false} width={64} />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    formatter={(value, name, item) => {
                      const cny = name === "china" ? item.payload.chinaCny : null;
                      const yen = formatJpy(Number(value));
                      return (
                        <ChartValue
                          color={item.color}
                          label={config[name as keyof typeof config].label}
                          value={cny === null ? yen : `${formatCny(cny)}（≈${yen}）`}
                        />
                      );
                    }}
                  />
                }
              />
              <ChartLegend itemSorter={null} content={<ChartLegendContent />} />
              {/* 観測が 1 か月だけでも見えるよう、点が少ないうちは点を描く。 */}
              {(["japan", "china"] as const).map((key) => (
                <Line
                  isAnimationActive={false}
                  connectNulls
                  dataKey={key}
                  dot={rows.length < 3}
                  key={key}
                  stroke={`var(--color-${key})`}
                  strokeWidth={2}
                  type="linear"
                />
              ))}
            </LineChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}
