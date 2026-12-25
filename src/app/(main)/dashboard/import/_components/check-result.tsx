"use client";

import * as React from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldContent, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { CsvImportResult } from "@/lib/api/types";
import { formatCny, formatJpy } from "@/lib/format";
import { useI18n } from "@/lib/i18n/use-i18n";

interface CheckResultProps {
  result: CsvImportResult;
  isPending: boolean;
  onImport: (removeDemo: boolean) => void;
}

/** 確認の結果。誤りがあれば直す場所を、なければ取り込む内容を見せる。 */
export function CheckResult({ result, isPending, onImport }: CheckResultProps) {
  return result.errorCount > 0 ? (
    <ErrorList result={result} />
  ) : (
    <ImportPreview isPending={isPending} onImport={onImport} result={result} />
  );
}

function ErrorList({ result }: { result: CsvImportResult }) {
  const { m } = useI18n();
  const d = m.dataImport;
  const hidden = result.errorCount - result.errors.length;

  return (
    <Card role="alert">
      <CardHeader>
        <CardTitle className="text-base text-destructive">{d.foundErrors(result.errorCount)}</CardTitle>
        <CardDescription>{d.foundErrorsDescription}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{d.line}</TableHead>
              <TableHead>{d.column}</TableHead>
              <TableHead>{d.problem}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {result.errors.map((error) => (
              <TableRow key={`${error.line}-${error.column}-${error.code}`}>
                <TableCell className="tabular-nums">{error.line ?? "—"}</TableCell>
                <TableCell className="max-w-48 truncate font-mono text-xs">{error.column ?? "—"}</TableCell>
                <TableCell className="min-w-60 whitespace-normal">{d.problems[error.code]}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {hidden > 0 ? <p className="text-muted-foreground text-sm">{d.moreErrors(hidden)}</p> : null}
      </CardContent>
    </Card>
  );
}

function ImportPreview({ result, isPending, onImport }: CheckResultProps) {
  const { m } = useI18n();
  const d = m.dataImport;
  const [removeDemo, setRemoveDemo] = React.useState(false);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{d.ready(result.validRows)}</CardTitle>
        <CardDescription>{d.readyDescription}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{d.line}</TableHead>
              <TableHead>{d.columns.name}</TableHead>
              <TableHead>{d.columns.category}</TableHead>
              <TableHead className="text-right">{m.productDetail.japanMarket}</TableHead>
              <TableHead className="text-right">{m.productDetail.chinaMarket}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {result.preview.map((row) => (
              <TableRow key={row.line}>
                <TableCell className="tabular-nums">{row.line}</TableCell>
                <TableCell className="max-w-72 truncate font-medium">{row.name}</TableCell>
                <TableCell className="max-w-40 truncate">{row.category}</TableCell>
                <TableCell className="text-right tabular-nums">{formatJpy(row.japanPrice)}</TableCell>
                <TableCell className="text-right tabular-nums">{formatCny(row.chinaPrice)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {result.validRows > result.preview.length ? (
          <p className="text-muted-foreground text-sm">{d.previewLimited(result.preview.length)}</p>
        ) : null}
      </CardContent>
      <CardFooter className="flex-col items-stretch gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Field className="sm:max-w-xl" orientation="horizontal">
          <Checkbox
            checked={removeDemo}
            disabled={isPending}
            id="remove-demo"
            onCheckedChange={(checked) => setRemoveDemo(checked === true)}
          />
          <FieldContent>
            <FieldLabel htmlFor="remove-demo">{d.removeDemo}</FieldLabel>
            <FieldDescription>{d.removeDemoHint}</FieldDescription>
          </FieldContent>
        </Field>
        <Button disabled={isPending} onClick={() => onImport(removeDemo)}>
          {isPending ? <Spinner data-icon="inline-start" /> : null}
          {d.import(result.validRows)}
        </Button>
      </CardFooter>
    </Card>
  );
}
