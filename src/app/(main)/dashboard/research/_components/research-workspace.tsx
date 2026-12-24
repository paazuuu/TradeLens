"use client";

import * as React from "react";

import { toast } from "sonner";

import type { CategoryTree, ResearchOptions, ResearchRun } from "@/lib/api/types";
import { useI18n } from "@/lib/i18n/use-i18n";
import { runResearch } from "@/server/actions";

import { ResearchForm } from "./research-form";
import { ResearchResult } from "./research-result";

interface ResearchWorkspaceProps {
  categories: string[];
  minMargin: number;
  minScore: number;
}

export function ResearchWorkspace({ categories, minMargin, minScore }: ResearchWorkspaceProps) {
  const { m } = useI18n();
  const [options, setOptions] = React.useState<ResearchOptions>({
    category: "",
    direction: "BOTH",
    includeSeasonal: true,
    includeOem: true,
    includeSimilar: true,
    minMargin,
    minScore,
  });
  const [outcome, setOutcome] = React.useState<{ run: ResearchRun; tree: CategoryTree } | null>(null);
  const [isPending, startTransition] = React.useTransition();

  function submit() {
    startTransition(async () => {
      const result = await runResearch(options);
      if (result.ok) setOutcome(result.data);
      else toast.error(m.errors[result.error]);
    });
  }

  if (outcome) return <ResearchResult onReset={() => setOutcome(null)} run={outcome.run} tree={outcome.tree} />;

  return (
    <ResearchForm
      categories={categories}
      isPending={isPending}
      onChange={setOptions}
      onSubmit={submit}
      options={options}
    />
  );
}
