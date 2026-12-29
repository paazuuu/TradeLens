"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { useI18n } from "@/lib/i18n/use-i18n";
import { sidebarItems } from "@/navigation/sidebar/sidebar-items";

export function NavMain() {
  const { m } = useI18n();
  const path = usePathname();
  const { setOpenMobile } = useSidebar();

  return sidebarItems.map((group) => (
    <SidebarGroup className="px-0 py-1 group-data-[collapsible=icon]:px-2" key={group.id}>
      <SidebarGroupLabel className="h-7 px-3">{m.nav.groups[group.id]}</SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>
          {group.items.map((item) => {
            const isActive = path === item.url || path.startsWith(`${item.url}/`);
            return (
              <SidebarMenuItem key={item.id}>
                <SidebarMenuButton
                  asChild
                  className="px-3 data-active:bg-sidebar-primary data-active:text-sidebar-primary-foreground data-active:hover:bg-sidebar-primary data-active:hover:text-sidebar-primary-foreground md:h-7"
                  isActive={isActive}
                  tooltip={m.nav.items[item.id]}
                >
                  <Link
                    aria-current={isActive ? "page" : undefined}
                    href={item.url}
                    onClick={() => setOpenMobile(false)}
                    prefetch={false}
                  >
                    <item.icon />
                    <span>{m.nav.items[item.id]}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  ));
}
