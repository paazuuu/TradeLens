"use client";

import type { ProductDetail } from "@/lib/api/types";
import { formatCny, formatJpy } from "@/lib/format";
import { useI18n } from "@/lib/i18n/use-i18n";
import { cn } from "@/lib/utils";

import { BuyVerdictLabel } from "../../../_components/buy-verdict";
import { Panel } from "../../../_components/panel";

/** 元で仕入れる商品は元を主に見せ、円を添える。 */
function price(yen: number | null, cny: number | null): { value: string; hint?: string } {
  if (yen === null) return { value: "—" };
  return cny === null ? { value: formatJpy(yen) } : { value: formatCny(cny), hint: `≈${formatJpy(yen)}` };
}

/** 仕入れて失敗する理由と、いくらまでなら仕入れてよいか。良い点より先に見せる。 */
export function BuyCheck({ detail }: { detail: ProductDetail }) {
  const { m } = useI18n();
  const b = m.buyCheck;
  const { buyCheck, purchaseLimits: limits, economics } = detail;
  const buyingCny = detail.bestDirection === "CN_TO_JP" ? detail.china.originalCny : null;

  const figures: { label: string; value: string; hint?: string; className?: string }[] = [
    { label: b.currentPrice, ...price(economics.cost.purchasePrice, buyingCny ?? null) },
    { label: b.breakEvenLimit, ...price(limits.breakEven, limits.breakEvenCny) },
    { label: b.safeLimit, ...price(limits.safe, limits.safeCny) },
    {
      label: b.stressedProfit,
      value: formatJpy(buyCheck.stressedProfit),
      className: buyCheck.stressedProfit <= 0 ? "text-destructive" : undefined,
    },
  ];

  return (
    <Panel
      action={<BuyVerdictLabel verdict={buyCheck.verdict} />}
      flush
      footer={<p className="text-pretty">{b.note}</p>}
      title={b.title}
    >
      <div className="grid lg:grid-cols-2 lg:divide-x">
        {buyCheck.concerns.length > 0 ? (
          <ul className="divide-y">
            {buyCheck.concerns.map((concern) => (
              <li className="px-3 py-2 text-sm" key={concern}>
                <span className="font-medium">{b.concerns[concern].label}</span>
                <p className="text-pretty text-muted-foreground">{b.concerns[concern].action}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-pretty px-3 py-2 text-sm">{b.noConcerns}</p>
        )}
        <dl className="divide-y max-lg:border-t">
          {figures.map((figure) => (
            <div className="flex items-baseline justify-between gap-4 px-3 py-2 text-sm" key={figure.label}>
              <dt className="text-muted-foreground">{figure.label}</dt>
              <dd className={cn("shrink-0 text-right font-medium tabular-nums", figure.className)}>
                {figure.value}
                {figure.hint ? (
                  <span className="ml-1 font-normal text-muted-foreground text-xs">{figure.hint}</span>
                ) : null}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </Panel>
  );
}
