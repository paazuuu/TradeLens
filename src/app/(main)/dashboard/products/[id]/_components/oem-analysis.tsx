"use client";

import { Progress } from "@/components/ui/progress";
import type { OemAnalysis as OemAnalysisData } from "@/lib/api/types";
import { useI18n } from "@/lib/i18n/use-i18n";

import { Panel } from "../../../_components/panel";

/** OEM 分析（Phase 2、UI-005 内）。 */
export function OemAnalysis({ analysis }: { analysis: OemAnalysisData }) {
  const { m } = useI18n();
  const o = m.oem;
  const supplyStability = Math.round(analysis.supplyStability * 100);

  const meters = [
    { label: o.likelihood, value: analysis.score, text: `${analysis.score}/100` },
    { label: o.supplyStability, value: supplyStability, text: `${supplyStability}%` },
  ];

  return (
    <Panel
      action={o.verdict[analysis.verdict]}
      contentClassName="flex flex-col gap-3"
      description={o.description}
      title={o.title}
    >
      {meters.map((meter) => (
        <div className="flex flex-col gap-1" key={meter.label}>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">{meter.label}</span>
            <span className="tabular-nums">{meter.text}</span>
          </div>
          <Progress aria-label={meter.label} className="h-2 rounded-none" value={meter.value} />
        </div>
      ))}
      {analysis.signals.length > 0 ? (
        <ul className="list-inside list-disc">
          {analysis.signals.map((signal) => (
            <li key={signal}>{o.signals[signal]}</li>
          ))}
        </ul>
      ) : null}
    </Panel>
  );
}
