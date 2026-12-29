"use client";

import Link from "next/link";

import type { ProductDetail } from "@/lib/api/types";
import { formatJpy, formatPercent } from "@/lib/format";
import { useI18n } from "@/lib/i18n/use-i18n";

import { PageTitle } from "../../../_components/page-header";
import { StatStrip } from "../../../_components/stat-strip";

export function ProductHeader({ detail }: { detail: ProductDetail }) {
  const { m } = useI18n();
  const p = m.productDetail;
  const c = m.opportunities.columns;
  const { estimatedProfit, marginRate } = detail.economics;

  const facts = [
    detail.category === detail.subCategory ? detail.category : `${detail.category} / ${detail.subCategory}`,
    detail.brand,
    detail.model ? `${p.model} ${detail.model}` : null,
    detail.isDemo ? m.demo.badge : null,
  ].filter((fact) => fact !== null);

  return (
    <div className="flex flex-col gap-3">
      <PageTitle
        action={
          <Link className="text-sm underline underline-offset-4" href="/dashboard/opportunities">
            {p.backToRanking}
          </Link>
        }
        description={facts.join(" ・ ")}
        title={detail.name}
      />
      <StatStrip
        className="sm:grid-cols-4 xl:grid-cols-8"
        stats={[
          { label: p.opportunityScore, value: detail.score },
          { label: c.direction, value: m.labels.directionShort[detail.bestDirection] },
          { label: p.estimatedProfit, value: formatJpy(estimatedProfit) },
          { label: p.margin, value: formatPercent(marginRate) },
          { label: c.priceGap, value: formatPercent(detail.priceGapRate) },
          { label: p.matchScore, value: detail.matchConfidence ?? "—", hint: m.labels.matchType[detail.matchType] },
          { label: c.season, value: m.labels.season[detail.seasonality] },
          { label: c.risk, value: m.labels.risk[detail.risk] },
        ]}
      />
    </div>
  );
}
