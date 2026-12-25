"use client";

import * as React from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import type { CsvImportResult } from "@/lib/api/types";
import { MAX_CSV_BYTES, MAX_CSV_ROWS } from "@/lib/csv-import";
import { useI18n } from "@/lib/i18n/use-i18n";
import { type ActionError, importCsv } from "@/server/actions";

import { CheckResult } from "./check-result";
import { ImportDone } from "./import-done";

export function CsvImporter() {
  const { m } = useI18n();
  const d = m.dataImport;
  const [file, setFile] = React.useState<File | null>(null);
  const [token, setToken] = React.useState("");
  const [result, setResult] = React.useState<CsvImportResult | null>(null);
  const [error, setError] = React.useState<ActionError | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const tooLarge = file !== null && file.size > MAX_CSV_BYTES;
  const tokenRejected = error === "operatorToken";

  function send({ dryRun, removeDemo }: { dryRun: boolean; removeDemo: boolean }) {
    if (file === null) return;
    const form = new FormData();
    form.set("file", file);
    form.set("token", token.trim());
    form.set("dryRun", String(dryRun));
    form.set("removeDemo", String(removeDemo));
    setError(null);
    startTransition(async () => {
      // 確認した後にファイルが書き換えられると、ブラウザは送信を拒む。
      const response = await importCsv(form).catch(() => ({ ok: false, error: "unavailable" }) as const);
      if (response.ok) setResult(response.data);
      else setError(response.error);
    });
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">{d.fileTitle}</CardTitle>
          <CardDescription>{d.fileDescription(MAX_CSV_ROWS)}</CardDescription>
        </CardHeader>
        <CardContent>
          <form
            className="flex flex-col gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              setResult(null);
              send({ dryRun: true, removeDemo: false });
            }}
          >
            <FieldGroup className="grid grid-cols-1 md:grid-cols-2">
              <Field data-invalid={tooLarge}>
                <FieldLabel htmlFor="csv-file">{d.file}</FieldLabel>
                <Input
                  accept=".csv,text/csv"
                  aria-invalid={tooLarge}
                  disabled={isPending}
                  id="csv-file"
                  onChange={(event) => {
                    setFile(event.target.files?.[0] ?? null);
                    setResult(null);
                    setError(null);
                  }}
                  type="file"
                />
                {tooLarge ? <FieldError>{d.fileTooLarge}</FieldError> : null}
              </Field>
              <Field data-invalid={tokenRejected}>
                <FieldLabel htmlFor="operator-token">{d.token}</FieldLabel>
                <Input
                  aria-invalid={tokenRejected}
                  autoComplete="off"
                  id="operator-token"
                  maxLength={500}
                  onChange={(event) => setToken(event.target.value)}
                  type="password"
                  value={token}
                />
                <FieldDescription>{d.tokenHint}</FieldDescription>
                {tokenRejected ? <FieldError>{m.errors.operatorToken}</FieldError> : null}
              </Field>
            </FieldGroup>
            {error !== null && !tokenRejected ? <FieldError>{m.errors[error]}</FieldError> : null}
            <div className="flex justify-end">
              <Button disabled={isPending || file === null || tooLarge || token.trim() === ""} type="submit">
                {isPending ? <Spinner data-icon="inline-start" /> : null}
                {isPending ? d.checking : d.check}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {result !== null && result.imported > 0 ? <ImportDone result={result} /> : null}
      {result !== null && result.imported === 0 ? (
        <CheckResult
          isPending={isPending}
          onImport={(removeDemo) => send({ dryRun: false, removeDemo })}
          result={result}
        />
      ) : null}
    </>
  );
}
