"use client";

import { useRouter } from "next/navigation";

import { Languages } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useI18n } from "@/lib/i18n/use-i18n";
import type { Locale } from "@/lib/preferences/locale";
import { usePreferencesStore } from "@/stores/preferences/preferences-provider";

const localeOptions: Locale[] = ["ja", "zh"];

export function LanguageSwitcher() {
  const { locale, m } = useI18n();
  const router = useRouter();
  const setPreference = usePreferencesStore((state) => state.setPreference);

  function changeLocale(next: Locale) {
    setPreference("locale", next);
    document.documentElement.lang = next;
    // ページのタイトルなど、サーバーで描画する文言も切り替える。
    router.refresh();
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button aria-label={m.language.label} size="icon-sm" variant="ghost">
          <Languages />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        <DropdownMenuLabel>{m.language.label}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {localeOptions.map((option) => (
          <DropdownMenuCheckboxItem
            checked={locale === option}
            key={option}
            onCheckedChange={() => changeLocale(option)}
          >
            {m.language[option]}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
