"use client";

import { ChartLine } from "lucide-react";
import { CartesianGrid, Line, LineChart, ReferenceLine, XAxis, YAxis } from "recharts";

import { Badge } from "@/components/ui/badge";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import type { ForecastSeries, PriceHistory, ProductForecast } from "@/lib/api/types";
import { formatCny, formatJpy } from "@/lib/format";
import { useI18n } from "@/lib/i18n/use-i18n";

import { StateMessage } from "../../../_components/state-message";
import { ChartValue } from "./chart-value";
import { MARKET_COLORS } from "./market-colors";

interface Observation {
  date: string;
  value: number | null;
}

interface ForecastCardProps {
  title: string;
  market: ProductForecast["market"];
  actual: Observation[];
  series: ForecastSeries;
  synthetic: boolean;
  /** これより小さい月あたりの変化は「横ばい」とみなす。 */
  flatWithin: number;
  formatValue: (value: number) => string;
}

function ForecastCard({ title, market, actual, series, synthetic, flatWithin, formatValue }: ForecastCardProps) {
  const { m } = useI18n();
  const f = m.forecast;

  const lastDate = actual.at(-1)?.date;
  const rows = [
    // 線がつながって見えるよう、最後の実績を見通しの始点としても使う。
    ...actual.map((point) => ({
      date: point.date,
      actual: point.value,
      forecast: point.date === lastDate ? point.value : null,
    })),
    ...series.points.map((point) => ({ date: point.date, actual: null, forecast: point.value })),
  ];

  let trend = f.trendFlat;
  if (series.slopePerMonth > flatWithin) trend = f.trendUp;
  if (series.slopePerMonth < -flatWithin) trend = f.trendDown;

  const config = {
    actual: { label: f.actual, theme: MARKET_COLORS[market] },
    forecast: { label: f.forecastLabel, theme: MARKET_COLORS[market] },
  } satisfies ChartConfig;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">
          {title}（{f.marketLabel[market]}）
        </CardTitle>
        <CardDescription>
          {trend} ・ {f.fit(series.fit)}
          <br />
          {f.method}
        </CardDescription>
        {synthetic ? (
          <CardAction>
            <Badge variant="outline">{m.demo.badge}</Badge>
          </CardAction>
        ) : null}
      </CardHeader>
      <CardContent>
        <ChartContainer className="h-56 w-full" config={config}>
          <LineChart accessibilityLayer data={rows} margin={{ top: 20, right: 12 }}>
            <CartesianGrid vertical={false} />
            <XAxis
              axisLine={false}
              dataKey="date"
              tickFormatter={(date: string) => m.seasonal.monthLabel(Number(date.slice(5, 7)))}
              tickLine={false}
              tickMargin={8}
            />
            <YAxis axisLine={false} domain={["auto", "auto"]} tickFormatter={formatValue} tickLine={false} width={64} />
            <ChartTooltip
              content={
                <ChartTooltipContent
                  formatter={(value, name, item) => (
                    <ChartValue
                      color={item.color}
                      label={config[name as keyof typeof config].label}
                      value={formatValue(Number(value))}
                    />
                  )}
                />
              }
            />
            <ReferenceLine
              label={{ value: `${f.forecastLabel} →`, position: "insideTopLeft", dy: -20, fontSize: 11 }}
              stroke="var(--border)"
              x={lastDate}
            />
            <Line
              isAnimationActive={false}
              connectNulls
              dataKey="actual"
              dot={false}
              stroke="var(--color-actual)"
              strokeWidth={2}
              type="linear"
            />
            <Line
              isAnimationActive={false}
              dataKey="forecast"
              dot={false}
              stroke="var(--color-forecast)"
              strokeDasharray="5 4"
              strokeWidth={2}
              type="linear"
            />
          </LineChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}

/** 販売先市場の価格と需要の見通し。履歴が足りなければ、その旨だけを示す。 */
export function PriceForecast({ history, forecast }: { history: PriceHistory; forecast: ProductForecast }) {
  const { m } = useI18n();
  const f = m.forecast;
  const { priceForecast, demandForecast, market, synthetic } = forecast;
  const inCny = forecast.priceCurrency === "CNY";
  const observations = market === "JP" ? history.japan : history.china;

  if (!priceForecast && !demandForecast) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">{f.priceForecast}</CardTitle>
        </CardHeader>
        <CardContent>
          <StateMessage
            description={f.notEnoughDescription(forecast.availableMonths, forecast.requiredMonths)}
            icon={ChartLine}
            title={f.notEnough}
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:gap-6 lg:grid-cols-2">
      {priceForecast ? (
        <ForecastCard
          actual={observations.map((point) => ({
            date: point.date,
            value: inCny ? (point.priceCny ?? null) : point.price,
          }))}
          flatWithin={inCny ? 0.05 : 1}
          formatValue={inCny ? formatCny : formatJpy}
          market={market}
          series={priceForecast}
          synthetic={synthetic}
          title={f.priceForecast}
        />
      ) : null}
      {demandForecast ? (
        <ForecastCard
          actual={observations.map((point) => ({ date: point.date, value: point.demand }))}
          flatWithin={0.1}
          formatValue={String}
          market={market}
          series={demandForecast}
          synthetic={synthetic}
          title={f.demandForecast}
        />
      ) : null}
    </div>
  );
}
