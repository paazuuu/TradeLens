import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export interface Stat {
  label: string;
  value: ReactNode;
  hint?: string;
}

/** 主要な数値を 1 本の帯に並べる。列数は件数に合わせて className で決める。 */
export function StatStrip({ stats, className }: { stats: Stat[]; className?: string }) {
  return (
    <dl className={cn("grid grid-cols-2 gap-px border bg-border", className)}>
      {stats.map((stat) => (
        <div className="flex min-w-0 flex-col gap-0.5 bg-card px-3 py-2 text-card-foreground" key={stat.label}>
          <dt className="text-muted-foreground text-xs">{stat.label}</dt>
          <dd className="font-semibold text-lg tabular-nums leading-tight">
            {stat.value}
            {stat.hint ? (
              <span className="block font-normal text-muted-foreground text-xs leading-normal">{stat.hint}</span>
            ) : null}
          </dd>
        </div>
      ))}
    </dl>
  );
}
