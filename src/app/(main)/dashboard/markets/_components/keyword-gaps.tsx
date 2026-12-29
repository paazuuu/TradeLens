"use client";

import { TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { KeywordGap } from "@/lib/api/types";
import { useI18n } from "@/lib/i18n/use-i18n";
import { cn } from "@/lib/utils";

import { DataGrid } from "../../_components/data-grid";
import { Panel } from "../../_components/panel";

const BIAS_CLASS: Record<KeywordGap["bias"], string> = {
  jp: "text-blue-700 dark:text-blue-300",
  cn: "text-rose-700 dark:text-rose-300",
  balanced: "text-muted-foreground",
};

/** 強度を細いバーで示す（幅は 0-100%）。 */
function StrengthBar({ value, className }: { value: number; className: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className="h-2 min-w-16 flex-1 bg-muted">
        <div className={cn("h-full", className)} style={{ width: `${value}%` }} />
      </div>
      <span className="w-7 text-right tabular-nums">{value}</span>
    </div>
  );
}

/** 中日市場のキーワード差分析（Phase 2、Markets 内）。 */
export function KeywordGaps({ gaps }: { gaps: KeywordGap[] }) {
  const { m } = useI18n();
  const k = m.keywords;

  return (
    <Panel description={k.description} flush title={k.title}>
      <DataGrid>
        <TableHeader>
          <TableRow>
            <TableHead>{k.keyword}</TableHead>
            <TableHead className="text-right">{k.products}</TableHead>
            <TableHead className="w-1/4">{k.jpStrength}</TableHead>
            <TableHead className="w-1/4">{k.cnStrength}</TableHead>
            <TableHead className="text-right">{k.gap}</TableHead>
            <TableHead>{k.advantage}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {gaps.map((gap) => (
            <TableRow key={gap.keyword}>
              <TableCell className="font-medium">{gap.keyword}</TableCell>
              <TableCell className="text-right tabular-nums">{gap.productCount}</TableCell>
              <TableCell>
                <StrengthBar className="bg-blue-600 dark:bg-blue-500" value={gap.jpStrength} />
              </TableCell>
              <TableCell>
                <StrengthBar className="bg-rose-600 dark:bg-rose-500" value={gap.cnStrength} />
              </TableCell>
              <TableCell className="text-right tabular-nums">{gap.gap > 0 ? `+${gap.gap}` : gap.gap}</TableCell>
              <TableCell className={BIAS_CLASS[gap.bias]}>{k.bias[gap.bias]}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </DataGrid>
    </Panel>
  );
}
