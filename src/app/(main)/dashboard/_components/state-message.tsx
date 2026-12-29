import type { ReactNode } from "react";

import type { LucideIcon } from "lucide-react";

import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";

/** データがない・使えない状態の案内。 */
export function StateMessage({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <Empty className="flex-none flex-row items-start justify-start gap-3 text-pretty border in-data-[slot=card]:border-0 border-solid bg-card in-data-[slot=card]:p-0 p-4 text-left">
      <Icon aria-hidden className="size-5 shrink-0 text-muted-foreground" />
      <div className="flex min-w-0 flex-col gap-3">
        <EmptyHeader className="max-w-prose items-start gap-1">
          <EmptyTitle className="tracking-normal">{title}</EmptyTitle>
          {description ? <EmptyDescription>{description}</EmptyDescription> : null}
        </EmptyHeader>
        {children ? <EmptyContent className="items-start">{children}</EmptyContent> : null}
      </div>
    </Empty>
  );
}
