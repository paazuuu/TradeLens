"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { useI18n } from "@/lib/i18n/use-i18n";

export function NotFoundMessage() {
  const { m } = useI18n();

  return (
    <Empty>
      <EmptyHeader>
        <EmptyTitle>{m.errors.notFoundTitle}</EmptyTitle>
        <EmptyDescription>{m.errors.notFoundDescription}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button asChild variant="outline">
          <Link href="/dashboard/default">{m.errors.goHome}</Link>
        </Button>
      </EmptyContent>
    </Empty>
  );
}
