"use client";

import { useEffect } from "react";

import { ServerCrash } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/use-i18n";

import { StateMessage } from "./_components/state-message";

export default function DashboardError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  const { m } = useI18n();

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div role="alert">
      <StateMessage description={m.errors.pageDescription} icon={ServerCrash} title={m.errors.pageTitle}>
        <Button onClick={() => retry()} variant="outline">
          {m.errors.retry}
        </Button>
      </StateMessage>
    </div>
  );
}
