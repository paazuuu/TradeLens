"use client";

import * as React from "react";

import Link from "next/link";

import { BellOff, Check, SunSnow, Target } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { Alert } from "@/lib/api/types";
import { formatDate, formatJpy } from "@/lib/format";
import type { Messages } from "@/lib/i18n/messages";
import { useI18n } from "@/lib/i18n/use-i18n";
import { cn } from "@/lib/utils";
import { markAlertRead } from "@/server/actions";

import { StateMessage } from "../../_components/state-message";

function alertHeading(alert: Alert, m: Messages): string {
  if (alert.kind === "season") return m.alerts.seasonApproaching;
  return alert.previousScore == null ? m.alerts.newOpportunity : m.alerts.scoreImproved;
}

/** アラートの根拠になった数値。 */
function alertFacts(alert: Alert, m: Messages): string[] {
  const facts: string[] = [];
  if (alert.direction) facts.push(m.labels.direction[alert.direction]);
  if (alert.score != null) {
    const change = alert.previousScore == null ? `${alert.score}` : `${alert.previousScore} → ${alert.score}`;
    facts.push(`${m.productDetail.opportunityScore} ${change}`);
  }
  if (alert.estimatedProfit != null) {
    facts.push(`${m.productDetail.estimatedProfit} ${formatJpy(alert.estimatedProfit)}`);
  }
  if (alert.daysToPeak != null) facts.push(m.seasonal.daysToPeak(alert.daysToPeak));
  if (alert.recommendedBuyMonth != null) {
    facts.push(`${m.seasonal.recommendedBuy} ${m.seasonal.monthLabel(alert.recommendedBuyMonth)}`);
  }
  return facts;
}

export function AlertList({ alerts, canMarkRead }: { alerts: Alert[]; canMarkRead: boolean }) {
  const { m } = useI18n();
  const [isPending, startTransition] = React.useTransition();

  if (alerts.length === 0) {
    return <StateMessage description={m.alerts.emptyDescription} icon={BellOff} title={m.alerts.empty} />;
  }

  function markRead(id: number) {
    startTransition(async () => {
      const result = await markAlertRead(id);
      if (!result.ok) toast.error(m.errors[result.error]);
    });
  }

  return (
    <Card>
      <CardContent>
        <ul className="flex flex-col divide-y">
          {alerts.map((alert) => {
            const Icon = alert.kind === "season" ? SunSnow : Target;
            return (
              <li className="flex items-start gap-3 py-4 first:pt-0 last:pb-0" key={alert.id}>
                <Icon aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                <div className={cn("flex min-w-0 flex-1 flex-col gap-1", alert.readAt && "text-muted-foreground")}>
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span>{alertHeading(alert, m)}</span>
                    {alert.readAt ? null : <Badge>{m.alerts.unread}</Badge>}
                  </div>
                  <Link className="font-medium hover:underline" href={`/dashboard/products/${alert.productId}`}>
                    {alert.productName}
                  </Link>
                  <p className="text-muted-foreground text-sm tabular-nums">{alertFacts(alert, m).join(" ・ ")}</p>
                  <p className="text-muted-foreground text-xs">{m.alerts.notified(formatDate(alert.createdAt))}</p>
                </div>
                {canMarkRead && !alert.readAt ? (
                  <Button disabled={isPending} onClick={() => markRead(alert.id)} size="sm" variant="ghost">
                    <Check data-icon="inline-start" />
                    {m.alerts.markRead}
                  </Button>
                ) : null}
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
