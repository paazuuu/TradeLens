"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { APP_CONFIG } from "@/config/app-config";
import { useI18n } from "@/lib/i18n/use-i18n";

export function DemoNotice() {
  const { m } = useI18n();

  return (
    <Card>
      <CardHeader>
        <CardTitle>{APP_CONFIG.name}</CardTitle>
        <CardDescription>{m.account.demoNotice}</CardDescription>
      </CardHeader>
      <CardContent>
        <Button asChild className="w-full">
          <Link href="/dashboard/default">{m.account.openDemo}</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
