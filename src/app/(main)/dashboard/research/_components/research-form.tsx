"use client";

import { Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Slider } from "@/components/ui/slider";
import { Spinner } from "@/components/ui/spinner";
import type { ResearchOptions } from "@/lib/api/types";
import { useI18n } from "@/lib/i18n/use-i18n";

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
    <Card>
      <CardHeader>
        <CardTitle>{r.formTitle}</CardTitle>
        <CardDescription>{r.formDescription}</CardDescription>
      </CardHeader>
      <CardContent>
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
                    <FieldLabel id={`${threshold.key}-label`}>{threshold.label}</FieldLabel>
                    <span className="text-sm tabular-nums">{threshold.display}</span>
                  </div>
                  <Slider
                    aria-labelledby={`${threshold.key}-label`}
                    max={threshold.max}
                    min={0}
                    onValueChange={([value]) => onChange({ ...options, [threshold.key]: value })}
                    step={5}
                    value={[options[threshold.key]]}
                  />
                </Field>
              ))}
            </div>

            <Field className="sm:items-end">
              <Button className="sm:w-auto!" disabled={isPending || options.category.trim().length === 0} type="submit">
                {isPending ? <Spinner data-icon="inline-start" /> : <Search data-icon="inline-start" />}
                {isPending ? r.running : r.start}
              </Button>
            </Field>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
