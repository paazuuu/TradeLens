/** グラフのツールチップの 1 行。単位の付いた値を見せる。 */
export function ChartValue({ color, label, value }: { color: string | undefined; label: string; value: string }) {
  return (
    <div className="flex w-full items-center gap-2">
      <span aria-hidden className="size-2.5 shrink-0 rounded-[2px]" style={{ backgroundColor: color }} />
      <span className="text-muted-foreground">{label}</span>
      <span className="ml-auto pl-2 font-medium text-foreground tabular-nums">{value}</span>
    </div>
  );
}
