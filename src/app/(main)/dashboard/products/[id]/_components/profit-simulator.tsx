"use client";

import * as React from "react";

import { RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import type { ProductDetail } from "@/lib/api/types";
import { formatCny, formatJpy, formatPercent } from "@/lib/format";
import { useI18n } from "@/lib/i18n/use-i18n";
import { cn } from "@/lib/utils";

type SimKey =
  | "sellPrice"
  | "purchasePrice"
  | "exchangeRate"
  | "intlShipping"
  | "domesticShipping"
  | "packaging"
  | "importTaxRate"
  | "platformFeeRate"
  | "otherRate";

/** 入力途中の空欄や小数点を保てるよう、文字列のまま持つ。率は % で表示する。 */
type SimInputs = Record<SimKey, string>;

const toPercentText = (rate: number) => String(Number((rate * 100).toFixed(2)));

/** 人民元で入力する欄。元の価格がわからない商品では、どちらも円で入力する。 */
function yuanField({ bestDirection, china }: ProductDetail): "sellPrice" | "purchasePrice" | null {
  if (!china.originalCny) return null;
  return bestDirection === "CN_TO_JP" ? "purchasePrice" : "sellPrice";
}

function initialInputs(detail: ProductDetail): SimInputs {
  const { economics } = detail;
  const { cost } = economics;
  const inYuan = yuanField(detail);
  const price = (key: "sellPrice" | "purchasePrice", yen: number) =>
    String(key === inYuan ? detail.china.originalCny : yen);
  return {
    sellPrice: price("sellPrice", economics.sellPrice),
    purchasePrice: price("purchasePrice", cost.purchasePrice),
    exchangeRate: String(detail.exchangeRate.rate),
    intlShipping: String(cost.intlShipping),
    domesticShipping: String(cost.domesticShipping),
    packaging: String(cost.packaging),
    importTaxRate: toPercentText(economics.importTaxRate),
    platformFeeRate: toPercentText(economics.platformFeeRate),
    otherRate: toPercentText(economics.otherRate),
  };
}

/** バックエンドの derive_economics_for と同じ式。人民元の価格は為替で円に直してから計算する。 */
function simulate(inputs: SimInputs, inYuan: ReturnType<typeof yuanField>) {
  const amount = (key: SimKey) => Math.max(0, Number(inputs[key]) || 0);
  const exchangeRate = amount("exchangeRate");
  const yen = (key: "sellPrice" | "purchasePrice") =>
    key === inYuan ? Math.round(amount(key) * exchangeRate) : amount(key);
  const sellPrice = yen("sellPrice");
  const purchasePrice = yen("purchasePrice");
  const fixedCost =
    purchasePrice +
    amount("intlShipping") +
    amount("domesticShipping") +
    amount("packaging") +
    Math.round((purchasePrice * amount("importTaxRate")) / 100);
  const feeRate = amount("platformFeeRate") / 100;
  const otherRate = amount("otherRate") / 100;
  const totalCost = fixedCost + Math.round(sellPrice * feeRate) + Math.round(sellPrice * otherRate);
  const profit = sellPrice - totalCost;
  const remainingRate = 1 - feeRate - otherRate;
  const breakEven = remainingRate > 0 ? Math.ceil(fixedCost / remainingRate) : null;
  return {
    chinaYen: inYuan === "sellPrice" ? sellPrice : purchasePrice,
    profit,
    margin: sellPrice > 0 ? profit / sellPrice : null,
    roi: totalCost > 0 ? profit / totalCost : null,
    breakEven,
    // 中国で売るなら、いくらで売ればよいかを元で示す。端数は赤字にならないよう切り上げる。
    breakEvenCny:
      breakEven !== null && inYuan === "sellPrice" && exchangeRate > 0
        ? Math.ceil((breakEven / exchangeRate) * 100) / 100
        : null,
  };
}

export function ProfitSimulator({ detail }: { detail: ProductDetail }) {
  const { m } = useI18n();
  const p = m.productDetail;
  const [inputs, setInputs] = React.useState<SimInputs>(() => initialInputs(detail));
  const inYuan = yuanField(detail);
  const { chinaYen, profit, margin, roi, breakEven, breakEvenCny } = simulate(inputs, inYuan);
  const priceLabel = (label: string, key: SimKey) => `${label}（${key === inYuan ? m.fx.unitYuan : m.fx.unitYen}）`;

  const fields: { key: SimKey; label: string; hint?: string }[] = [
    ...(
      [
        ["sellPrice", p.sellPrice],
        ["purchasePrice", p.purchasePrice],
      ] as const
    ).map(([key, label]) => ({
      key,
      label: priceLabel(label, key),
      hint: key === inYuan ? `≈${formatJpy(chinaYen)}` : undefined,
    })),
    ...(inYuan ? [{ key: "exchangeRate" as const, label: m.settings.exchangeRate }] : []),
    { key: "intlShipping", label: p.intlShipping },
    { key: "domesticShipping", label: p.domesticShipping },
    { key: "packaging", label: p.packaging },
    { key: "importTaxRate", label: p.importTaxRate },
    { key: "platformFeeRate", label: p.platformFeeRate },
    { key: "otherRate", label: p.otherRate },
  ];

  const results: { label: string; value: string; className?: string; hint?: string }[] = [
    {
      label: p.estimatedProfit,
      value: formatJpy(profit),
      className: profit >= 0 ? "text-green-700 dark:text-green-300" : "text-destructive",
    },
    { label: p.margin, value: margin === null ? "—" : formatPercent(margin) },
    { label: p.roi, value: roi === null ? "—" : formatPercent(roi) },
    {
      label: p.breakEven,
      value: breakEven === null ? "—" : formatJpy(breakEven),
      hint: breakEvenCny === null ? undefined : formatCny(breakEvenCny),
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{m.simulator.title}</CardTitle>
        <CardDescription>{m.simulator.description}</CardDescription>
        <CardAction>
          <Button onClick={() => setInputs(initialInputs(detail))} size="sm" variant="ghost">
            <RotateCcw data-icon="inline-start" />
            {m.simulator.reset}
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <FieldGroup className="grid grid-cols-2 gap-3">
          {fields.map((field) => (
            <Field key={field.key}>
              <FieldLabel className="font-normal text-muted-foreground text-xs" htmlFor={`sim-${field.key}`}>
                {field.label}
              </FieldLabel>
              <Input
                className="tabular-nums"
                id={`sim-${field.key}`}
                inputMode="decimal"
                min={0}
                onChange={(event) => setInputs((prev) => ({ ...prev, [field.key]: event.target.value }))}
                step="any"
                type="number"
                value={inputs[field.key]}
              />
              {field.hint ? <FieldDescription className="text-xs">{field.hint}</FieldDescription> : null}
            </Field>
          ))}
        </FieldGroup>

        <Separator />

        <div aria-live="polite" className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          {results.map((result) => (
            <div className="flex flex-col gap-1" key={result.label}>
              <span className="text-muted-foreground text-xs">{result.label}</span>
              <span className={cn("font-semibold text-xl tabular-nums", result.className)}>{result.value}</span>
              {result.hint ? <span className="text-muted-foreground text-xs tabular-nums">{result.hint}</span> : null}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
