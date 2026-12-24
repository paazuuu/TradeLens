"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type { OemAnalysis as OemAnalysisData } from "@/lib/api/types";
import { useI18n } from "@/lib/i18n/use-i18n";

/** OEM 分析（Phase 2、UI-005 内）。 */
export function OemAnalysis({ analysis }: { analysis: OemAnalysisData }) {
  const { m } = useI18n();
  const o = m.oem;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{o.title}</CardTitle>
        <CardDescription>{o.description}</CardDescription>
        <CardAction>
          <Badge variant={analysis.verdict === "unlikely" ? "outline" : "secondary"}>
            {o.verdict[analysis.verdict]}
          </Badge>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">{o.likelihood}</span>
            <span className="tabular-nums">{analysis.score}/100</span>
          </div>
          <Progress aria-label={o.likelihood} value={analysis.score} />
        </div>
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">{o.supplyStability}</span>
            <span className="tabular-nums">{Math.round(analysis.supplyStability * 100)}%</span>
          </div>
          <Progress aria-label={o.supplyStability} value={Math.round(analysis.supplyStability * 100)} />
        </div>

        {analysis.signals.length > 0 ? (
          <div className="flex flex-wrap gap-2 pt-1">
            {analysis.signals.map((signal) => (
              <Badge key={signal} variant="outline">
                {o.signals[signal]}
              </Badge>
            ))}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
