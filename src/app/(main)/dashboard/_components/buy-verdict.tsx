"use client";

import { CircleCheck, CircleX, TriangleAlert } from "lucide-react";

import type { BuyCheck } from "@/lib/api/types";
import { useI18n } from "@/lib/i18n/use-i18n";
import { cn } from "@/lib/utils";

const STYLE = {
  skip: { icon: CircleX, className: "text-destructive" },
  verify: { icon: TriangleAlert, className: "text-yellow-800 dark:text-yellow-300" },
  clear: { icon: CircleCheck, className: "text-green-800 dark:text-green-300" },
} as const;

/** 仕入れの判定。表では、いちばん重い懸念と残りの件数を添える。 */
export function BuyVerdictLabel({ check, showConcern = false }: { check: BuyCheck; showConcern?: boolean }) {
  const { m } = useI18n();
  const { icon: Icon, className } = STYLE[check.verdict];
  const [first, ...rest] = check.concerns;

  return (
    <span className="flex flex-col">
      <span className={cn("inline-flex items-center gap-1 font-medium", className)}>
        <Icon aria-hidden className="size-3.5 shrink-0" />
        {m.buyCheck.verdict[check.verdict]}
      </span>
      {showConcern && first ? (
        <span className="text-muted-foreground text-xs">
          {m.buyCheck.concerns[first].label}
          {rest.length > 0 ? ` ${m.buyCheck.more(rest.length)}` : null}
        </span>
      ) : null}
    </span>
  );
}
