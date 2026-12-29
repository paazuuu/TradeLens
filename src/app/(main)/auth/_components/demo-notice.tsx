"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { APP_CONFIG } from "@/config/app-config";
import { useI18n } from "@/lib/i18n/use-i18n";

import { Panel } from "../../dashboard/_components/panel";

export function DemoNotice() {
  const { m } = useI18n();

  return (
    <Panel description={m.account.demoNotice} headingLevel="h1" title={APP_CONFIG.name}>
      <Button asChild className="w-full">
        <Link href="/dashboard/default">{m.account.openDemo}</Link>
      </Button>
    </Panel>
  );
}
