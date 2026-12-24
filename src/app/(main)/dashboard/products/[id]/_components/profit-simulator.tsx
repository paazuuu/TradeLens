"use client";

import * as React from "react";

import { RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import type { ProductDetail } from "@/lib/api/types";
import { formatJpy, formatPercent } from "@/lib/format";
import { useI18n } from "@/lib/i18n/use-i18n";
import { cn } from "@/lib/utils";

type SimKey =
  | "sellPrice"
  | "purchasePrice"
  | "intlShipping"
  | "domesticShipping"
  | "packaging"
  | "importTaxRate"
  | "platformFeeRate"
  | "otherRate";

/** 入力途中の空欄や小数点を保てるよう、文字列のまま持つ。率は % で表示する。 */
type SimInputs = Record<SimKey, string>;

const toPercentText = (rate: number) => String(Number((rate * 100).toFixed(2)));

function initialInputs({ economics }: ProductDetail): SimInputs {
  const { cost } = economics;
  return {
    sellPrice: String(economics.sellPrice),
    purchasePrice: String(cost.purchasePrice),
    intlShipping: String(cost.intlShipping),
    domesticShipping: String(cost.domesticShipping),
    packaging: String(cost.packaging),
    importTaxRate: toPercentText(economics.importTaxRate),
    platformFeeRate: toPercentText(economics.platformFeeRate),
    otherRate: toPercentText(economics.otherRate),
  };
}

/** バックエンドの derive_economics_for と同じ式。売価や仕入価格を変えると、税と手数料も連動する。 */
function simulate(inputs: SimInputs) {
  const amount = (key: SimKey) => Math.max(0, Number(inputs[key]) || 0);
  const sellPrice = amount("sellPrice");
  const purchasePrice = amount("purchasePrice");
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
  return {
    profit,
    margin: sellPrice > 0 ? profit / sellPrice : null,
    roi: totalCost > 0 ? profit / totalCost : null,
    breakEven: remainingRate > 0 ? Math.ceil(fixedCost / remainingRate) : null,
  };
}

export function ProfitSimulator({ detail }: { detail: ProductDetail }) {
  const { m } = useI18n();
  const p = m.productDetail;
  const [inputs, setInputs] = React.useState<SimInputs>(() => initialInputs(detail));
  const { profit, margin, roi, breakEven } = simulate(inputs);

  const fields: { key: SimKey; label: string }[] = [
    { key: "sellPrice", label: p.sellPrice },
    { key: "purchasePrice", label: p.purchasePrice },
    { key: "intlShipping", label: p.intlShipping },
    { key: "domesticShipping", label: p.domesticShipping },
    { key: "packaging", label: p.packaging },
    { key: "importTaxRate", label: p.importTaxRate },
    { key: "platformFeeRate", label: p.platformFeeRate },
    { key: "otherRate", label: p.otherRate },
  ];

  const results = [
    {
      label: p.estimatedProfit,
      value: formatJpy(profit),
      className: profit >= 0 ? "text-green-700 dark:text-green-300" : "text-destructive",
    },
    { label: p.margin, value: margin === null ? "—" : formatPercent(margin) },
    { label: p.roi, value: roi === null ? "—" : formatPercent(roi) },
    { label: p.breakEven, value: breakEven === null ? "—" : formatJpy(breakEven) },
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
            </Field>
          ))}
        </FieldGroup>

        <Separator />

        <div aria-live="polite" className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          {results.map((result) => (
            <div className="flex flex-col gap-1" key={result.label}>
              <span className="text-muted-foreground text-xs">{result.label}</span>
              <span className={cn("font-semibold text-xl tabular-nums", result.className)}>{result.value}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
