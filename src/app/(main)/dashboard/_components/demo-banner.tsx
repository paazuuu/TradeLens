"use client";

import { FlaskConical } from "lucide-react";

import { useI18n } from "@/lib/i18n/use-i18n";

/**
 * 架空の数値が混ざっていることを、すべての画面で示す帯。
 * generatedAt があればデモ版（全データが架空）、なければ接続中の API に見本商品が残っている状態。
 */
export function DemoBanner({ generatedAt }: { generatedAt?: string }) {
  const { m } = useI18n();

  return (
    <aside className="flex items-start gap-2 border-b bg-muted px-4 py-2 text-sm lg:px-6">
      <FlaskConical aria-hidden className="mt-0.5 size-4 shrink-0" />
      <p className="text-muted-foreground">
        {generatedAt ? (
          <>
            <span className="mr-2 font-medium text-foreground">{m.demo.title}</span>
            {m.demo.description(generatedAt.slice(0, 10))}
          </>
        ) : (
          m.demo.partial
        )}
      </p>
    </aside>
  );
}
