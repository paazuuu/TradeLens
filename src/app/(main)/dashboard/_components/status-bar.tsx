"use client";

import type { TradeDirection } from "@/lib/api/types";
import { useI18n } from "@/lib/i18n/use-i18n";

export type ProductCounts = Record<TradeDirection, number> & { total: number };

/** 画面の最下部に常に出す帯。どこにつながっていて、何件の商品を見ているかを示す。 */
export function StatusBar({ isDemo, counts }: { isDemo: boolean; counts: ProductCounts | null }) {
  const { m } = useI18n();
  const s = m.statusBar;
  const connected = counts ? s.connected : s.disconnected;

  return (
    <footer className="sticky bottom-0 z-40 bg-primary pb-[env(safe-area-inset-bottom)] text-primary-foreground text-xs">
      <div className="flex min-h-6 items-center gap-4 px-3">
        <span className="flex-1 truncate">{isDemo ? s.demo : connected}</span>
        {counts ? (
          <>
            <span className="shrink-0 tabular-nums">{s.products(counts.total)}</span>
            {(["JP_TO_CN", "CN_TO_JP"] as const).map((direction) => (
              <span className="shrink-0 tabular-nums" key={direction}>
                {m.labels.directionShort[direction]} {counts[direction]}
              </span>
            ))}
          </>
        ) : null}
      </div>
    </footer>
  );
}
