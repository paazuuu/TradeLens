import type { ReactNode } from "react";

import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface PanelProps {
  title?: ReactNode;
  /** 見出しのすぐ下に出す補足。数値の読み方に必要なときだけ付ける。 */
  description?: ReactNode;
  action?: ReactNode;
  footer?: ReactNode;
  /** 表のように、端まで使う中身のとき。 */
  flush?: boolean;
  headingLevel?: "h1" | "h2";
  role?: "alert";
  contentClassName?: string;
  children: ReactNode;
}

/** 題名の帯と枠線を持つ区画。画面の中身はすべてこの中に置く。 */
export function Panel({
  title,
  description,
  action,
  footer,
  flush = false,
  headingLevel: Heading = "h2",
  role,
  contentClassName,
  children,
}: PanelProps) {
  return (
    <Card className="min-w-0 gap-0 py-0 ring-border [--card-spacing:--spacing(3)]" role={role}>
      {title ? (
        <CardHeader className="flex min-h-9 items-center justify-between gap-2 border-b bg-muted py-1 [.border-b]:pb-1">
          <CardTitle className="min-w-0 text-sm">
            <Heading className="text-balance font-semibold">{title}</Heading>
          </CardTitle>
          {action ? <CardAction className="shrink-0 self-center text-sm">{action}</CardAction> : null}
        </CardHeader>
      ) : null}
      {description ? (
        <CardDescription className={cn("text-pretty px-3 pt-2 text-xs", flush && "border-b pb-2")}>
          {description}
        </CardDescription>
      ) : null}
      <CardContent className={cn("min-w-0", flush ? "px-0" : "py-3", contentClassName)}>{children}</CardContent>
      {footer ? <CardFooter className="py-2">{footer}</CardFooter> : null}
    </Card>
  );
}
