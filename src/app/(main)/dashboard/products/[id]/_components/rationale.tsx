"use client";

import { CircleCheck, TriangleAlert } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import type { ProductDetail } from "@/lib/api/types";
import { formatDate } from "@/lib/format";
import { useI18n } from "@/lib/i18n/use-i18n";

/** 有望と判定した理由・注意点・データの出どころ。 */
export function Rationale({ detail }: { detail: ProductDetail }) {
  const { m } = useI18n();
  const p = m.productDetail;
  const strengths = detail.reasons.filter((reason) => reason !== "highRisk");
  const isRisky = detail.reasons.includes("highRisk");

  const facts = [
    { label: p.dataSource, value: detail.isDemo ? p.demoSource : detail.source },
    { label: p.dataRetrieved, value: detail.retrievedAt ? formatDate(detail.retrievedAt) : "—" },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{p.reasonsTitle}</CardTitle>
        <CardDescription>{p.reasonsDescription}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {strengths.length > 0 ? (
          <ul className="flex flex-col gap-2">
            {strengths.map((reason) => (
              <li className="flex items-center gap-2 text-sm" key={reason}>
                <CircleCheck aria-hidden className="size-4 shrink-0 text-green-700 dark:text-green-300" />
                {m.reasons[reason]}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground text-sm">{p.noReasons}</p>
        )}

        {isRisky ? (
          <Alert variant="destructive">
            <TriangleAlert />
            <AlertTitle>{p.cautionTitle}</AlertTitle>
            <AlertDescription>{m.reasons.highRisk}</AlertDescription>
          </Alert>
        ) : null}

        <Separator />

        <div className="flex flex-col gap-2 text-sm">
          <h3 className="font-medium">{p.dataTitle}</h3>
          <dl className="flex flex-col gap-1.5">
            {facts.map((fact) => (
              <div className="flex justify-between gap-4" key={fact.label}>
                <dt className="text-muted-foreground">{fact.label}</dt>
                <dd className="tabular-nums">{fact.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </CardContent>
    </Card>
  );
}
