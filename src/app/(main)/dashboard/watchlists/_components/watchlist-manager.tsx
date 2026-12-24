"use client";

import * as React from "react";

import Link from "next/link";

import { Plus, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import type { WatchItem, WatchKind } from "@/lib/api/types";
import { useI18n } from "@/lib/i18n/use-i18n";
import { type ActionResult, addWatch, removeWatch } from "@/server/actions";

interface WatchlistManagerProps {
  items: WatchItem[];
  products: { id: string; name: string }[];
}

export function WatchlistManager({ items, products }: WatchlistManagerProps) {
  const { m } = useI18n();
  const w = m.watchlists;
  const [category, setCategory] = React.useState("");
  const [productId, setProductId] = React.useState("");
  const [isPending, startTransition] = React.useTransition();

  const watched = new Set(items.filter((item) => item.kind === "product").map((item) => item.value));

  function run(operation: () => Promise<ActionResult>, onSuccess?: () => void) {
    startTransition(async () => {
      const result = await operation();
      if (result.ok) onSuccess?.();
      else toast.error(m.errors[result.error]);
    });
  }

  const add = (kind: WatchKind, value: string, clear: () => void) => run(() => addWatch({ kind, value }), clear);

  function renderItems(kind: WatchKind, emptyText: string) {
    const shown = items.filter((item) => item.kind === kind);
    if (shown.length === 0) return <p className="text-muted-foreground text-sm">{emptyText}</p>;
    return (
      <ul className="flex flex-col divide-y">
        {shown.map((item) => (
          <li className="flex items-center justify-between gap-2 py-1.5 text-sm" key={item.id}>
            {kind === "product" ? (
              <Link className="truncate hover:underline" href={`/dashboard/products/${item.value}`}>
                {item.label}
              </Link>
            ) : (
              <span className="truncate">{item.label}</span>
            )}
            <Button
              aria-label={`${w.remove}: ${item.label}`}
              disabled={isPending}
              onClick={() => run(() => removeWatch(item.id))}
              size="icon-sm"
              variant="ghost"
            >
              <X />
            </Button>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">{w.categoriesTitle}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              add("category", category, () => setCategory(""));
            }}
          >
            <Field>
              <FieldLabel htmlFor="watch-category">{w.categoryLabel}</FieldLabel>
              <div className="flex gap-2">
                <Input
                  id="watch-category"
                  maxLength={100}
                  onChange={(event) => setCategory(event.target.value)}
                  placeholder={w.addPlaceholder}
                  value={category}
                />
                <Button disabled={isPending || category.trim() === ""} type="submit" variant="outline">
                  <Plus data-icon="inline-start" />
                  {w.add}
                </Button>
              </div>
            </Field>
          </form>
          {renderItems("category", w.emptyCategories)}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{w.productsTitle}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              add("product", productId, () => setProductId(""));
            }}
          >
            <Field>
              <FieldLabel htmlFor="watch-product">{w.productLabel}</FieldLabel>
              <div className="flex gap-2">
                <NativeSelect
                  className="w-full min-w-0 flex-1"
                  id="watch-product"
                  onChange={(event) => setProductId(event.target.value)}
                  value={productId}
                >
                  <NativeSelectOption value="">{w.selectProduct}</NativeSelectOption>
                  {products
                    .filter((product) => !watched.has(product.id))
                    .map((product) => (
                      <NativeSelectOption key={product.id} value={product.id}>
                        {product.name}
                      </NativeSelectOption>
                    ))}
                </NativeSelect>
                <Button disabled={isPending || productId === ""} type="submit" variant="outline">
                  <Plus data-icon="inline-start" />
                  {w.add}
                </Button>
              </div>
            </Field>
          </form>
          {renderItems("product", w.emptyProducts)}
        </CardContent>
      </Card>
    </div>
  );
}
