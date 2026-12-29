import type { ReactNode } from "react";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { AppSidebar } from "@/app/(main)/dashboard/_components/sidebar/app-sidebar";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import type { Opportunity } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { isDemoMode } from "@/server/api";
import { getAuthPolicy, getOpportunities, getUser } from "@/server/data";
import { demo } from "@/server/demo";
import { getPreference } from "@/server/server-actions";

import { DemoBanner } from "./_components/demo-banner";
import { LanguageSwitcher } from "./_components/header/language-switcher";
import { LayoutControls } from "./_components/header/layout-controls";
import { SearchDialog } from "./_components/header/search-dialog";
import { ThemeSwitcher } from "./_components/header/theme-switcher";
import { type ProductCounts, StatusBar } from "./_components/status-bar";

function countProducts(items: Opportunity[]): ProductCounts {
  const toChina = items.filter((item) => item.bestDirection === "JP_TO_CN").length;
  return { total: items.length, JP_TO_CN: toChina, CN_TO_JP: items.length - toChina };
}

export default async function Layout({ children }: Readonly<{ children: ReactNode }>) {
  const cookieStore = await cookies();
  const defaultOpen = cookieStore.get("sidebar_state")?.value !== "false";
  const [variant, collapsible, user, policy, products] = await Promise.all([
    getPreference("sidebar_variant"),
    getPreference("sidebar_collapsible"),
    // API の障害は各画面が error.tsx で示す。外枠まで巻き込まない。
    getUser().catch(() => undefined),
    getAuthPolicy().catch(() => undefined),
    getOpportunities().catch(() => null),
  ]);
  // データの保護は API が担う。ここでは、データを読まない画面でもログインへ案内する。
  if (policy?.loginRequired && user === null) redirect("/auth/login");

  return (
    <SidebarProvider
      defaultOpen={defaultOpen}
      style={
        {
          "--sidebar-width": "calc(var(--spacing) * 56)",
        } as React.CSSProperties
      }
    >
      <AppSidebar collapsible={collapsible} isDemo={isDemoMode} user={user ?? null} variant={variant} />
      <SidebarInset
        className={cn(
          "[html[data-content-layout=centered]_&>*]:mx-auto",
          "[html[data-content-layout=centered]_&>*]:w-full",
          "[html[data-content-layout=centered]_&>*]:max-w-screen-2xl",
          "peer-data-[variant=inset]:border",
          "[--dashboard-header-height:--spacing(10)]",
          "min-w-0 overflow-x-clip",
        )}
      >
        <header
          className={cn(
            "flex h-10 shrink-0 items-center gap-2 border-b bg-sidebar",
            // Handle sticky navbar style with conditional classes so z-index and rounded corners remain consistent across all SidebarVariant layouts.
            "[html[data-navbar-style=sticky]_&]:sticky [html[data-navbar-style=sticky]_&]:top-0 [html[data-navbar-style=sticky]_&]:z-50 [html[data-navbar-style=sticky]_&]:overflow-hidden [html[data-navbar-style=sticky]_&]:rounded-t-[inherit]",
          )}
        >
          <div className="flex w-full items-center justify-between px-3">
            <div className="flex items-center gap-1 lg:gap-2">
              <SidebarTrigger className="-ml-1" />
              <Separator
                orientation="vertical"
                className="mx-2 data-[orientation=vertical]:h-4 data-[orientation=vertical]:self-center"
              />
              <SearchDialog />
            </div>
            <div className="flex items-center gap-1">
              <LayoutControls />
              <LanguageSwitcher />
              <ThemeSwitcher />
            </div>
          </div>
        </header>
        {products?.some((item) => item.isDemo) ? (
          <DemoBanner generatedAt={isDemoMode ? demo.generatedAt : undefined} />
        ) : null}
        {/* Pages can set data-content-padding="false" to render full-bleed app layouts. */}
        <div className="min-h-0 min-w-0 flex-1 overflow-x-hidden p-3 has-data-[content-padding=false]:p-0">
          {children}
        </div>
        <StatusBar counts={products ? countProducts(products) : null} isDemo={isDemoMode} />
      </SidebarInset>
    </SidebarProvider>
  );
}
