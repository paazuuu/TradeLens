"use client";

import * as React from "react";

import { FlaskConical, NotebookPen, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { Trade, TradeReport } from "@/lib/api/types";
import { useI18n } from "@/lib/i18n/use-i18n";

import { Panel } from "../../_components/panel";
import { StateMessage } from "../../_components/state-message";
import { ForecastGaps } from "./forecast-gaps";
import { TradeDialog, type TradeProduct } from "./trade-dialog";
import { TradeSummary } from "./trade-summary";
import { TradeTable } from "./trade-table";
import { VerdictResults } from "./verdict-results";

interface TradeManagerProps {
  report: TradeReport;
  products: TradeProduct[];
  /** デモ版には保存先がないため、見るだけにする。 */
  canRecord: boolean;
  initialProductId?: string;
  today: string;
}

export function TradeManager({ report, products, canRecord, initialProductId, today }: TradeManagerProps) {
  const { m } = useI18n();
  const t = m.trades;
  const { trades, summary } = report;
  // 開いている入力画面。trade がなければ新しい記録。
  const [editing, setEditing] = React.useState<{ trade?: Trade } | null>(
    canRecord && initialProductId ? { trade: undefined } : null,
  );

  function close() {
    setEditing(null);
    // 商品の指定を残すと、再読み込みのたびに入力画面が開いてしまう。
    if (initialProductId) window.history.replaceState(null, "", "/dashboard/trades");
  }

  const addButton = canRecord ? (
    <Button onClick={() => setEditing({})}>
      <Plus data-icon="inline-start" />
      {t.add}
    </Button>
  ) : null;

  return (
    <>
      {canRecord ? null : (
        <p className="flex items-center gap-2 text-sm">
          <FlaskConical aria-hidden className="size-4 shrink-0 text-muted-foreground" />
          {t.demoNotice}
        </p>
      )}
      {trades.length === 0 ? (
        <StateMessage description={t.emptyDescription} icon={NotebookPen} title={t.empty}>
          {addButton}
        </StateMessage>
      ) : (
        <>
          <TradeSummary summary={summary} />
          <Panel action={addButton} flush title={t.listTitle}>
            <TradeTable canEdit={canRecord} onEdit={(trade) => setEditing({ trade })} trades={trades} />
          </Panel>
          {summary.finished > 0 ? (
            <div className="grid grid-cols-1 items-start gap-3 xl:grid-cols-2">
              <ForecastGaps summary={summary} />
              <VerdictResults results={summary.byVerdict} />
            </div>
          ) : null}
        </>
      )}
      {editing ? (
        <TradeDialog
          exchangeRate={report.exchangeRate.rate}
          initialProductId={initialProductId}
          onClose={close}
          products={products}
          today={today}
          trade={editing.trade}
        />
      ) : null}
    </>
  );
}
