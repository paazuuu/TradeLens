"use client";

import * as React from "react";

import { useRouter } from "next/navigation";

import { Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Kbd } from "@/components/ui/kbd";
import { useI18n } from "@/lib/i18n/use-i18n";
import { sidebarItems } from "@/navigation/sidebar/sidebar-items";

/** 画面名で移動するための検索（Ctrl+J / ⌘J）。 */
export function SearchDialog() {
  const { m } = useI18n();
  const [open, setOpen] = React.useState(false);
  const router = useRouter();

  React.useEffect(() => {
    const toggle = (event: KeyboardEvent) => {
      if (event.key === "j" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    document.addEventListener("keydown", toggle);
    return () => document.removeEventListener("keydown", toggle);
  }, []);

  return (
    <>
      <Button aria-label={m.nav.search} onClick={() => setOpen(true)} variant="outline" size="sm">
        <Search data-icon="inline-start" />
        <span className="hidden sm:inline">{m.nav.search}</span>
        <Kbd className="hidden sm:inline-flex">Ctrl+J</Kbd>
      </Button>
      <CommandDialog description={m.nav.searchPlaceholder} onOpenChange={setOpen} open={open} title={m.nav.search}>
        <Command>
          <CommandInput placeholder={m.nav.searchPlaceholder} />
          <CommandList>
            <CommandEmpty>{m.nav.searchEmpty}</CommandEmpty>
            {sidebarItems.map((group) => (
              <CommandGroup heading={m.nav.groups[group.id]} key={group.id}>
                {group.items.map((item) => (
                  <CommandItem
                    key={item.id}
                    keywords={[item.id]}
                    onSelect={() => {
                      setOpen(false);
                      router.push(item.url);
                    }}
                    value={m.nav.items[item.id]}
                  >
                    <item.icon />
                    {m.nav.items[item.id]}
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  );
}
