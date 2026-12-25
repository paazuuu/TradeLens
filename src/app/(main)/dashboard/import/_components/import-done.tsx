"use client";

import Link from "next/link";

import { CircleCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { CsvImportResult } from "@/lib/api/types";
import { useI18n } from "@/lib/i18n/use-i18n";

import { StateMessage } from "../../_components/state-message";

export function ImportDone({ result }: { result: CsvImportResult }) {
  const { m } = useI18n();
  const d = m.dataImport;

  return (
    <div role="status">
      <StateMessage
        description={result.demoRemoved > 0 ? d.demoRemoved(result.demoRemoved) : undefined}
        icon={CircleCheck}
        title={d.done(result.imported)}
      >
        <Button asChild>
          <Link href="/dashboard/products">{d.viewProducts}</Link>
        </Button>
      </StateMessage>
    </div>
  );
}
