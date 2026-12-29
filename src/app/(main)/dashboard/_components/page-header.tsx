"use client";

import type { ReactNode } from "react";

import type { Messages } from "@/lib/i18n/messages";
import { useI18n } from "@/lib/i18n/use-i18n";

/** 開いている画面を示すタブと、その説明。 */
export function PageTitle({
  title,
  description,
  action,
}: {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-end justify-between gap-3 border-primary border-b-2">
        <h1 className="min-w-0 text-balance bg-primary px-3 py-1 font-semibold text-primary-foreground text-sm">
          {title}
        </h1>
        {action ? <div className="shrink-0 pb-1">{action}</div> : null}
      </div>
      {description ? <p className="text-pretty text-muted-foreground text-sm">{description}</p> : null}
    </div>
  );
}

/** i18n 対応のページ見出し。Server Component のページから section キーで呼び出す。 */
export function PageHeader({ section }: { section: keyof Messages["pageHeaders"] }) {
  const { m } = useI18n();
  return <PageTitle {...m.pageHeaders[section]} />;
}
