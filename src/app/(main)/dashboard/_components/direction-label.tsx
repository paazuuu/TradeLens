import type { TradeDirection } from "@/lib/api/types";
import { cn } from "@/lib/utils";

/** 売買の方向。日本から売るものは青、中国から仕入れるものは赤系で示す。 */
export function DirectionLabel({ direction, label }: { direction: TradeDirection; label: string }) {
  return (
    <span
      className={cn(
        "whitespace-nowrap",
        direction === "JP_TO_CN" ? "text-blue-700 dark:text-blue-300" : "text-rose-700 dark:text-rose-300",
      )}
    >
      {label}
    </span>
  );
}
