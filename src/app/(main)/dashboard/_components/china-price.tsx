import { formatCny, formatJpy } from "@/lib/format";

/** 中国側の価格。現地通貨（元）を主に見せ、円は換算した目安として添える。 */
export function ChinaPrice({ cny, yen }: { cny: number | null | undefined; yen: number }) {
  if (cny === null || cny === undefined) return formatJpy(yen);
  return (
    <span className="inline-flex flex-col items-end">
      <span>{formatCny(cny)}</span>
      <span className="font-normal text-muted-foreground text-xs">≈{formatJpy(yen)}</span>
    </span>
  );
}
