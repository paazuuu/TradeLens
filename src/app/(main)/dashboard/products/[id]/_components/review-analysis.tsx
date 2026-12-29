"use client";

import { MessageSquareOff } from "lucide-react";

import { Progress } from "@/components/ui/progress";
import type { ReviewAnalysis as ReviewAnalysisData } from "@/lib/api/types";
import { useI18n } from "@/lib/i18n/use-i18n";

import { Panel } from "../../../_components/panel";
import { StateMessage } from "../../../_components/state-message";

/** レビュー分析。レビューの取得元がない商品では、未接続であることを示す。 */
export function ReviewAnalysis({ analysis }: { analysis: ReviewAnalysisData | null }) {
  const { m } = useI18n();
  const r = m.reviews;

  if (!analysis) {
    return (
      <Panel title={r.title}>
        <StateMessage description={r.notConnectedDescription} icon={MessageSquareOff} title={r.notConnected} />
      </Panel>
    );
  }

  return (
    <Panel action={m.demo.badge} contentClassName="flex flex-col gap-3" description={r.description} title={r.title}>
      <div className="flex items-end gap-3">
        <span className="font-semibold text-2xl tabular-nums leading-none">{analysis.overall}</span>
        <span className="text-muted-foreground text-sm">
          / 100 ・ {r.overall} ・ {r.sampleSize} {analysis.sampleSize.toLocaleString()}
        </span>
      </div>

      {/* 肯定/中立/否定の構成比。 */}
      <div className="flex flex-col gap-1.5">
        <div className="flex h-2.5 w-full">
          <div className="bg-green-600 dark:bg-green-500" style={{ width: `${analysis.positive}%` }} />
          <div className="bg-muted-foreground/40" style={{ width: `${analysis.neutral}%` }} />
          <div className="bg-red-600 dark:bg-red-500" style={{ width: `${analysis.negative}%` }} />
        </div>
        <div className="flex justify-between text-muted-foreground text-xs tabular-nums">
          <span>
            {r.positive} {analysis.positive}%
          </span>
          <span>
            {r.neutral} {analysis.neutral}%
          </span>
          <span>
            {r.negative} {analysis.negative}%
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2 xl:grid-cols-3">
        {analysis.aspects.map((aspect) => (
          <div className="flex flex-col gap-1" key={aspect.aspect}>
            <div className="flex items-center justify-between text-sm">
              <span>{r.aspects[aspect.aspect]}</span>
              <span className="tabular-nums">
                {aspect.sentiment}
                <span className="ml-2 text-muted-foreground text-xs">
                  {r.mentions} {aspect.mentions.toLocaleString()}
                </span>
              </span>
            </div>
            <Progress aria-label={r.aspects[aspect.aspect]} className="h-1.5 rounded-none" value={aspect.sentiment} />
          </div>
        ))}
      </div>
    </Panel>
  );
}
