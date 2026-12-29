import type { ComponentProps } from "react";

import { Table } from "@/components/ui/table";
import { cn } from "@/lib/utils";

/** 罫線で区切った密な表。中身は通常の Table 部品で組み立てる。 */
export function DataGrid({ className, ...props }: ComponentProps<typeof Table>) {
  return (
    <Table
      className={cn(
        "**:data-[slot=table-cell]:border-r **:data-[slot=table-cell]:px-2 **:data-[slot=table-cell]:py-1.5 **:data-[slot=table-cell]:last:border-r-0",
        "**:data-[slot=table-head]:h-8 **:data-[slot=table-head]:border-r **:data-[slot=table-head]:bg-muted **:data-[slot=table-head]:px-2 **:data-[slot=table-head]:font-normal **:data-[slot=table-head]:text-xs **:data-[slot=table-head]:last:border-r-0",
        "[&_tbody_[data-slot=table-row]]:hover:bg-accent [&_tbody_[data-slot=table-row]]:hover:text-accent-foreground",
        className,
      )}
      {...props}
    />
  );
}
