"use client";

import { PackageOpen, RotateCcw, SearchX } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { CategoryTree, ResearchRun } from "@/lib/api/types";
import { useI18n } from "@/lib/i18n/use-i18n";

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
    <div className="flex flex-col gap-4 md:gap-6">
      <Card>
        <CardHeader>
          <CardTitle>{r.resultTitle(options.category)}</CardTitle>
          <CardDescription>{r.resultDescription(result.productsAnalyzed, result.opportunitiesFound)}</CardDescription>
          <CardAction>
            <Button onClick={onReset} size="sm" variant="outline">
              <RotateCcw data-icon="inline-start" />
              {r.reset}
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent>
          {result.productsAnalyzed === 0 ? (
            <StateMessage
              description={r.noDataDescription(options.category)}
              icon={PackageOpen}
              title={r.noDataTitle}
            />
          ) : (
            <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {stats.map((stat) => (
                <div className="flex flex-col gap-1" key={stat.label}>
                  <dt className="text-muted-foreground text-sm">{stat.label}</dt>
                  <dd className="font-semibold text-2xl tabular-nums">{stat.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </CardContent>
      </Card>

      {matches.length > 0 ? <OpportunityRanking data={matches} title="matches" /> : null}
      {matches.length === 0 && result.productsAnalyzed > 0 ? (
        <StateMessage description={r.noMatchDescription} icon={SearchX} title={r.noMatchTitle} />
      ) : null}

      {tree.subCategories.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{r.decompositionTitle}</CardTitle>
            <CardDescription>{r.decompositionDescription}</CardDescription>
            <CardAction>
              <Badge variant="secondary">{tree.source === "ai" ? r.sourceAi : r.sourceRule}</Badge>
            </CardAction>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
            {tree.subCategories.map((sub) => (
              <div className="flex flex-col gap-1.5" key={sub.name}>
                <h3 className="font-medium text-sm">{sub.name}</h3>
                <p className="text-muted-foreground text-sm">{sub.productTypes.join("、")}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
