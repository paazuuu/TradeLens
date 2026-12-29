"use client";

import { PackageOpen, RotateCcw, SearchX } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { CategoryTree, ResearchRun } from "@/lib/api/types";
import { useI18n } from "@/lib/i18n/use-i18n";

import { Panel } from "../../_components/panel";
import { StatStrip } from "../../_components/stat-strip";
import { StateMessage } from "../../_components/state-message";
import { OpportunityRanking } from "../../opportunities/_components/opportunity-ranking";

interface ResearchResultProps {
  run: ResearchRun;
  tree: CategoryTree;
  onReset: () => void;
}

export function ResearchResult({ run, tree, onReset }: ResearchResultProps) {
  const { m } = useI18n();
  const r = m.research;
  const { result, options, matches } = run;

  const stats = [
    { label: r.statsAnalyzed, value: result.productsAnalyzed },
    { label: r.statsFound, value: result.opportunitiesFound },
    { label: m.labels.direction.JP_TO_CN, value: result.jpToCn },
    { label: m.labels.direction.CN_TO_JP, value: result.cnToJp },
  ];

  return (
    <div className="flex flex-col gap-3">
      <Panel
        action={
          <Button onClick={onReset} size="sm" variant="outline">
            <RotateCcw data-icon="inline-start" />
            {r.reset}
          </Button>
        }
        title={r.resultTitle(options.category)}
      >
        {result.productsAnalyzed === 0 ? (
          <StateMessage description={r.noDataDescription(options.category)} icon={PackageOpen} title={r.noDataTitle} />
        ) : (
          <p>{r.resultDescription(result.productsAnalyzed, result.opportunitiesFound)}</p>
        )}
      </Panel>

      {result.productsAnalyzed > 0 ? <StatStrip className="lg:grid-cols-4" stats={stats} /> : null}

      {matches.length > 0 ? <OpportunityRanking data={matches} title="matches" /> : null}
      {matches.length === 0 && result.productsAnalyzed > 0 ? (
        <StateMessage description={r.noMatchDescription} icon={SearchX} title={r.noMatchTitle} />
      ) : null}

      {tree.subCategories.length > 0 ? (
        <Panel
          action={tree.source === "ai" ? r.sourceAi : r.sourceRule}
          contentClassName="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3"
          description={r.decompositionDescription}
          title={r.decompositionTitle}
        >
          {tree.subCategories.map((sub) => (
            <div className="flex flex-col" key={sub.name}>
              <h3 className="font-medium text-sm">{sub.name}</h3>
              <p className="text-muted-foreground text-sm">{sub.productTypes.join("、")}</p>
            </div>
          ))}
        </Panel>
      ) : null}
    </div>
  );
}
