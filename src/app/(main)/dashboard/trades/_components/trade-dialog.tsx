"use client";

import * as React from "react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Spinner } from "@/components/ui/spinner";
import type { Trade, TradeDirection } from "@/lib/api/types";
import { formatJpy } from "@/lib/format";
import { useI18n } from "@/lib/i18n/use-i18n";
import { newTradeSchema, type TradeField, tradeCurrencies, tradeSchema } from "@/lib/trades";
import { saveTrade } from "@/server/actions";

import { useReturnFocus } from "./use-return-focus";

export interface TradeProduct {
  id: string;
  name: string;
  bestDirection: TradeDirection;
}

interface TradeDialogProps {
  /** 編集する記録。なければ新しく記録する。 */
  trade?: Trade;
  products: TradeProduct[];
  initialProductId?: string;
  exchangeRate: number;
  today: string;
  onClose: () => void;
}

interface Draft {
  productId: string;
  direction: TradeDirection;
  purchasedOn: string;
  quantity: string;
  unitCost: string;
  exchangeRate: string;
  soldQuantity: string;
  salesTotal: string;
  costsTotal: string;
  closed: boolean;
  note: string;
}

type TextField = Exclude<TradeField, "productId" | "direction" | "closed">;

/** 空欄は、必須の項目では誤り（NaN）、売れた数と売上では「まだ 0」とみなす。 */
const required = (text: string) => (text.trim() === "" ? Number.NaN : Number(text));

function fromDraft(draft: Draft) {
  return {
    ...draft,
    quantity: required(draft.quantity),
    unitCost: required(draft.unitCost),
    exchangeRate: required(draft.exchangeRate),
    soldQuantity: Number(draft.soldQuantity),
    salesTotal: Number(draft.salesTotal),
    costsTotal: draft.costsTotal.trim() === "" ? null : Number(draft.costsTotal),
  };
}

export function TradeDialog({ trade, products, initialProductId, exchangeRate, today, onClose }: TradeDialogProps) {
  const { m } = useI18n();
  const t = m.trades;
  const [draft, setDraft] = React.useState<Draft>(() => ({
    productId: trade?.productId ?? initialProductId ?? "",
    direction:
      trade?.direction ?? products.find((product) => product.id === initialProductId)?.bestDirection ?? "CN_TO_JP",
    purchasedOn: trade?.purchasedOn ?? today,
    quantity: trade?.quantity.toString() ?? "",
    unitCost: trade?.unitCost.toString() ?? "",
    exchangeRate: (trade?.exchangeRate ?? exchangeRate).toString(),
    soldQuantity: trade?.soldQuantity ? trade.soldQuantity.toString() : "",
    salesTotal: trade?.salesTotal ? trade.salesTotal.toString() : "",
    costsTotal: trade?.costsTotal?.toString() ?? "",
    closed: trade?.closed ?? false,
    note: trade?.note ?? "",
  }));
  const [invalid, setInvalid] = React.useState<ReadonlySet<PropertyKey>>(new Set());
  const [isPending, startTransition] = React.useTransition();
  const returnFocus = useReturnFocus();

  const currency = tradeCurrencies(draft.direction);
  const update = (changes: Partial<Draft>) => setDraft((previous) => ({ ...previous, ...changes }));

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const parsed = (trade ? tradeSchema : newTradeSchema).safeParse(fromDraft(draft));
    const wrong = new Set<PropertyKey>(parsed.error?.issues.map((issue) => issue.path[0]) ?? []);
    setInvalid(wrong);
    if (!parsed.success) {
      const first = Array.from(form.elements).find((element) => wrong.has(element.id.replace("trade-", "")));
      if (first instanceof HTMLElement) first.focus();
      return;
    }
    startTransition(async () => {
      const result = await saveTrade(parsed.data, trade?.id);
      if (result.ok) {
        toast.success(m.common.saved);
        onClose();
      } else toast.error(m.errors[result.error]);
    });
  }

  /** 誤りの説明と補足を、入力欄に結び付ける。 */
  function describe(name: TradeField, hint?: string) {
    const isInvalid = invalid.has(name);
    const id = `trade-${name}`;
    const ids = [hint ? `${id}-hint` : null, isInvalid ? `${id}-error` : null].filter((value) => value !== null);
    return {
      control: { id, "aria-invalid": isInvalid, "aria-describedby": ids.length > 0 ? ids.join(" ") : undefined },
      notes: (
        <>
          {hint ? <FieldDescription id={`${id}-hint`}>{hint}</FieldDescription> : null}
          {isInvalid ? <FieldError id={`${id}-error`}>{t.invalid[name]}</FieldError> : null}
        </>
      ),
    };
  }

  function renderInput(name: TextField, label: string, options: { hint?: string; type?: "number" | "date" | "text" }) {
    const { hint, type = "number" } = options;
    const { control, notes } = describe(name, hint);
    return (
      <Field data-invalid={invalid.has(name)}>
        <FieldLabel htmlFor={control.id}>{label}</FieldLabel>
        <Input
          {...control}
          inputMode={type === "number" ? "decimal" : undefined}
          maxLength={type === "text" ? 500 : undefined}
          onChange={(event) => update({ [name]: event.target.value })}
          step={type === "number" ? "any" : undefined}
          type={type}
          value={draft[name]}
        />
        {notes}
      </Field>
    );
  }

  const product = describe("productId");
  const quantity = Number(draft.quantity);
  const plannedCosts = trade && quantity > 0 ? `${t.plannedCosts(formatJpy(trade.plan.costs * quantity))}` : "";

  return (
    <Dialog onOpenChange={(open) => (open || isPending ? null : onClose())} open>
      <DialogContent
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-2xl"
        showCloseButton={false}
        {...returnFocus}
      >
        <DialogHeader>
          <DialogTitle>{trade ? t.editTitle : t.addTitle}</DialogTitle>
          <DialogDescription>{trade ? t.editDescription : t.addDescription}</DialogDescription>
        </DialogHeader>
        <form className="flex flex-col gap-4" noValidate onSubmit={submit}>
          <FieldSet>
            <FieldLegend className="w-full border-b pb-1 font-semibold" variant="label">
              {t.purchaseGroup}
            </FieldLegend>
            <FieldGroup className="grid grid-cols-1 sm:grid-cols-2">
              <Field data-invalid={invalid.has("productId")}>
                <FieldLabel htmlFor={product.control.id}>{t.product}</FieldLabel>
                <NativeSelect
                  {...product.control}
                  className="w-full"
                  disabled={trade !== undefined}
                  onChange={(event) => {
                    const chosen = products.find((item) => item.id === event.target.value);
                    update({ productId: event.target.value, ...(chosen ? { direction: chosen.bestDirection } : {}) });
                  }}
                  value={draft.productId}
                >
                  <NativeSelectOption value="">{t.selectProduct}</NativeSelectOption>
                  {products.map((item) => (
                    <NativeSelectOption key={item.id} value={item.id}>
                      {item.name}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
                {product.notes}
              </Field>
              <Field>
                <FieldLabel htmlFor="trade-direction">{t.direction}</FieldLabel>
                <NativeSelect
                  className="w-full"
                  disabled={trade !== undefined}
                  id="trade-direction"
                  onChange={(event) =>
                    update({ direction: event.target.value === "JP_TO_CN" ? "JP_TO_CN" : "CN_TO_JP" })
                  }
                  value={draft.direction}
                >
                  <NativeSelectOption value="CN_TO_JP">{m.labels.direction.CN_TO_JP}</NativeSelectOption>
                  <NativeSelectOption value="JP_TO_CN">{m.labels.direction.JP_TO_CN}</NativeSelectOption>
                </NativeSelect>
              </Field>
              {renderInput("purchasedOn", t.purchasedOn, { type: "date" })}
              {renderInput("quantity", t.quantity, {})}
              {renderInput("unitCost", t.unitCost(t.currency[currency.purchase]), {})}
              {renderInput("exchangeRate", t.exchangeRate, { hint: t.exchangeRateHint })}
            </FieldGroup>
          </FieldSet>
          <FieldSet>
            <FieldLegend className="w-full border-b pb-1 font-semibold" variant="label">
              {t.salesGroup}
            </FieldLegend>
            <FieldGroup className="grid grid-cols-1 sm:grid-cols-2">
              {renderInput("soldQuantity", t.soldQuantity, {})}
              {renderInput("salesTotal", t.salesTotal(t.currency[currency.sales]), { hint: t.salesTotalHint })}
              {renderInput("costsTotal", t.costsTotal, { hint: `${t.costsTotalHint}${plannedCosts}` })}
              {renderInput("note", t.note, { type: "text" })}
              <Field className="sm:col-span-2" orientation="horizontal">
                <Checkbox
                  checked={draft.closed}
                  id="trade-closed"
                  onCheckedChange={(checked) => update({ closed: checked === true })}
                />
                <FieldLabel htmlFor="trade-closed">{t.closed}</FieldLabel>
              </Field>
            </FieldGroup>
          </FieldSet>
          <DialogFooter>
            <Button disabled={isPending} onClick={onClose} type="button" variant="outline">
              {t.cancel}
            </Button>
            <Button disabled={isPending} type="submit">
              {isPending ? <Spinner data-icon="inline-start" /> : null}
              {t.save}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
