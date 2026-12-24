import { Badge } from "@/components/ui/badge";
import type { TradeDirection } from "@/lib/api/types";

/** 売買の方向。日本から売るものは青、中国から仕入れるものは赤系で示す。 */
export function DirectionBadge({ direction, label }: { direction: TradeDirection; label: string }) {
  return (
    <Badge
      className={
        direction === "JP_TO_CN"
          ? "border-blue-700/25 text-blue-700 dark:border-blue-300/25 dark:text-blue-300"
          : "border-rose-700/25 text-rose-700 dark:border-rose-300/25 dark:text-rose-300"
      }
      variant="outline"
    >
      {label}
    </Badge>
  );
}
