"use client";

import * as React from "react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import type { ExchangeRateInfo, SettingsDefaults, SettingsView, UserSettings } from "@/lib/api/types";
import { formatJpy } from "@/lib/format";
import type { Messages } from "@/lib/i18n/messages";
import { useI18n } from "@/lib/i18n/use-i18n";
import { DEFAULT_MIN_MARGIN, DEFAULT_MIN_SCORE, userSettingsSchema } from "@/lib/research";
import { saveSettings } from "@/server/actions";

type SettingKey = keyof UserSettings;
type Draft = Record<SettingKey, string>;

/** 標準値そのままの状態。空欄（null）は標準値に従うことを表す。 */
const STANDARD: UserSettings = {
  exchangeRate: null,
  intlShipping: null,
  domesticShipping: null,
  importTaxRate: null,
  platformFeeRate: null,
  minMargin: DEFAULT_MIN_MARGIN,
  minScore: DEFAULT_MIN_SCORE,
};

const SETTING_KEYS = Object.keys(STANDARD) as SettingKey[];

function toDraft(settings: UserSettings): Draft {
  return Object.fromEntries(SETTING_KEYS.map((key) => [key, settings[key]?.toString() ?? ""])) as Draft;
}

function fromDraft(draft: Draft): Record<SettingKey, number | null> {
  return Object.fromEntries(
    SETTING_KEYS.map((key) => [key, draft[key].trim() === "" ? null : Number(draft[key])]),
  ) as Record<SettingKey, number | null>;
}

function shippingHint(rates: SettingsDefaults["intlShipping"], s: Messages["settings"]): string {
  return s.standardBySize(formatJpy(rates.S), formatJpy(rates.M), formatJpy(rates.L));
}

/** 標準レートは、いつ・どこの値かまで示す。 */
function exchangeRateHint({ rate, source, asOf }: ExchangeRateInfo, s: Messages["settings"]): string {
  const origin = s.exchangeRateSource[source];
  return s.standardValue(`${rate}（${asOf ? `${origin}, ${asOf}` : origin}）`);
}

export function SettingsForm({ view }: { view: SettingsView }) {
  const { m } = useI18n();
  const s = m.settings;
  const { defaults } = view;
  const [draft, setDraft] = React.useState<Draft>(() => toDraft(view.settings));
  const [invalid, setInvalid] = React.useState<ReadonlySet<PropertyKey>>(new Set());
  const [isPending, startTransition] = React.useTransition();

  function save(next: Draft) {
    const parsed = userSettingsSchema.safeParse(fromDraft(next));
    setInvalid(new Set(parsed.error?.issues.map((issue) => issue.path[0]) ?? []));
    if (!parsed.success) return;
    startTransition(async () => {
      const result = await saveSettings(parsed.data);
      if (result.ok) toast.success(m.common.saved);
      else toast.error(m.errors[result.error]);
    });
  }

  const groups: {
    title: string;
    description: string;
    fields: { key: SettingKey; label: string; hint?: string }[];
  }[] = [
    {
      title: s.fxTitle,
      description: s.exchangeRateHint,
      fields: [{ key: "exchangeRate", label: s.exchangeRate, hint: exchangeRateHint(defaults.exchangeRate, s) }],
    },
    {
      title: s.costTitle,
      description: s.costDescription,
      fields: [
        { key: "intlShipping", label: s.intlShipping, hint: shippingHint(defaults.intlShipping, s) },
        { key: "domesticShipping", label: s.domesticShipping, hint: shippingHint(defaults.domesticShipping, s) },
        { key: "importTaxRate", label: s.importTaxRate, hint: s.standardValue(`${defaults.importTaxRate}%`) },
        { key: "platformFeeRate", label: s.platformFeeRate, hint: s.standardValue(`${defaults.platformFeeRate}%`) },
      ],
    },
    {
      title: s.thresholdTitle,
      description: s.thresholdDescription,
      fields: [
        { key: "minMargin", label: s.minMargin },
        { key: "minScore", label: s.minScore },
      ],
    },
  ];

  return (
    <form
      className="flex max-w-3xl flex-col gap-4 md:gap-6"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        save(draft);
      }}
    >
      {groups.map((group) => (
        <Card key={group.title}>
          <CardHeader>
            <CardTitle className="text-base">{group.title}</CardTitle>
            <CardDescription>{group.description}</CardDescription>
          </CardHeader>
          <CardContent>
            <FieldGroup className="grid grid-cols-1 sm:grid-cols-2">
              {group.fields.map((field) => (
                <Field data-invalid={invalid.has(field.key)} key={field.key}>
                  <FieldLabel htmlFor={field.key}>{field.label}</FieldLabel>
                  <Input
                    aria-invalid={invalid.has(field.key)}
                    id={field.key}
                    inputMode="decimal"
                    onChange={(event) => setDraft((prev) => ({ ...prev, [field.key]: event.target.value }))}
                    step="any"
                    type="number"
                    value={draft[field.key]}
                  />
                  {field.hint ? <FieldDescription>{field.hint}</FieldDescription> : null}
                  {invalid.has(field.key) ? <FieldError>{s.invalidValue}</FieldError> : null}
                </Field>
              ))}
            </FieldGroup>
          </CardContent>
        </Card>
      ))}

      <div className="flex justify-end gap-2">
        <Button
          disabled={isPending}
          onClick={() => {
            const standard = toDraft(STANDARD);
            setDraft(standard);
            save(standard);
          }}
          type="button"
          variant="outline"
        >
          {s.clear}
        </Button>
        <Button disabled={isPending} type="submit">
          {isPending ? <Spinner data-icon="inline-start" /> : null}
          {s.save}
        </Button>
      </div>
    </form>
  );
}
