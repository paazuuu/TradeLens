"use client";

import { Download } from "lucide-react";

import { Button } from "@/components/ui/button";
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CSV_COLUMNS, CSV_TEMPLATE_URL } from "@/lib/csv-import";
import { useI18n } from "@/lib/i18n/use-i18n";

import { DataGrid } from "../../_components/data-grid";
import { Panel } from "../../_components/panel";

export function ColumnGuide() {
  const { m } = useI18n();
  const d = m.dataImport;

  return (
    <Panel
      action={
        <Button asChild size="sm" variant="outline">
          <a download="tradelens-template.csv" href={CSV_TEMPLATE_URL}>
            <Download data-icon="inline-start" />
            {d.template}
          </a>
        </Button>
      }
      description={d.columnsDescription}
      flush
      title={d.columnsTitle}
    >
      <DataGrid>
        <TableHeader>
          <TableRow>
            <TableHead>{d.column}</TableHead>
            <TableHead>{d.required}</TableHead>
            <TableHead>{d.description}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {CSV_COLUMNS.map(({ column, required, values }) => (
            <TableRow key={column}>
              <TableCell className="font-mono text-xs">{column}</TableCell>
              <TableCell className={required ? "font-medium" : "text-muted-foreground"}>
                {required ? d.required : d.optional}
              </TableCell>
              <TableCell className="whitespace-normal">
                {d.columns[column]}
                {values ? (
                  <span className="block font-mono text-muted-foreground text-xs">{values.join(" / ")}</span>
                ) : null}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </DataGrid>
    </Panel>
  );
}
