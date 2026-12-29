"use client";

import { Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Spinner } from "@/components/ui/spinner";
import type { ResearchOptions } from "@/lib/api/types";
import { useI18n } from "@/lib/i18n/use-i18n";

import { Panel } from "../../_components/panel";

interface ResearchFormProps {
  /** 登録済みの商品があるカテゴリー。 */
  categories: string[];
  options: ResearchOptions;
  isPending: boolean;
  onChange: (options: ResearchOptions) => void;
  onSubmit: () => void;
}

export function ResearchForm({ categories, options, isPending, onChange, onSubmit }: ResearchFormProps) {
  const { m } = useI18n();
  const r = m.research;

  const directions = [
    { value: "BOTH", label: r.directionBoth },
    { value: "JP_TO_CN", label: m.labels.direction.JP_TO_CN },
    { value: "CN_TO_JP", label: m.labels.direction.CN_TO_JP },
  ] as const;

  const includes = [
    { key: "includeSeasonal", label: r.includeSeasonal },
    { key: "includeOem", label: r.includeOem },
    { key: "includeSimilar", label: r.includeSimilar },
  ] as const;

  const thresholds = [
    { key: "minMargin", label: r.minMargin, max: 60, display: `${options.minMargin}%` },
    { key: "minScore", label: r.minScore, max: 100, display: String(options.minScore) },
  ] as const;

  return (
    <Panel title={r.formTitle}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
      >
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="category">{r.categoryLabel}</FieldLabel>
            <Input
              id="category"
              maxLength={100}
              onChange={(event) => onChange({ ...options, category: event.target.value })}
              placeholder={r.categoryPlaceholder}
              pattern=".*\S.*"
              required
              value={options.category}
            />
            <div className="flex flex-wrap gap-1.5">
              {categories.map((category) => (
                <Button
                  key={category}
                  onClick={() => onChange({ ...options, category })}
                  size="sm"
                  type="button"
                  variant="outline"
                >
                  {category}
                </Button>
              ))}
            </div>
          </Field>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <FieldSet>
              <FieldLegend variant="label">{r.directionLegend}</FieldLegend>
              <RadioGroup
                onValueChange={(value) => onChange({ ...options, direction: value as ResearchOptions["direction"] })}
                value={options.direction}
              >
                {directions.map((direction) => (
                  <Field key={direction.value} orientation="horizontal">
                    <RadioGroupItem id={direction.value} value={direction.value} />
                    <FieldLabel className="font-normal" htmlFor={direction.value}>
                      {direction.label}
                    </FieldLabel>
                  </Field>
                ))}
              </RadioGroup>
            </FieldSet>

            <FieldSet>
              <FieldLegend variant="label">{r.includeLegend}</FieldLegend>
              <FieldGroup data-slot="checkbox-group">
                {includes.map((include) => (
                  <Field key={include.key} orientation="horizontal">
                    <Checkbox
                      checked={options[include.key]}
                      id={include.key}
                      onCheckedChange={(checked) => onChange({ ...options, [include.key]: checked === true })}
                    />
                    <FieldLabel className="font-normal" htmlFor={include.key}>
                      {include.label}
                    </FieldLabel>
                  </Field>
                ))}
              </FieldGroup>
            </FieldSet>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {thresholds.map((threshold) => (
              <Field key={threshold.key}>
                <div className="flex items-center justify-between">
                  <FieldLabel htmlFor={threshold.key}>{threshold.label}</FieldLabel>
                  <output className="text-sm tabular-nums" htmlFor={threshold.key}>
                    {threshold.display}
                  </output>
                </div>
                <input
                  className="h-5 cursor-pointer accent-primary outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  id={threshold.key}
                  max={threshold.max}
                  min={0}
                  onChange={(event) => onChange({ ...options, [threshold.key]: Number(event.target.value) })}
                  step={5}
                  type="range"
                  value={options[threshold.key]}
                />
              </Field>
            ))}
          </div>

          <Field className="sm:items-end">
            <Button className="sm:w-auto!" disabled={isPending} type="submit">
              {isPending ? <Spinner data-icon="inline-start" /> : <Search data-icon="inline-start" />}
              {isPending ? r.running : r.start}
            </Button>
          </Field>
        </FieldGroup>
      </form>
    </Panel>
  );
}
