import {
  BarChart3,
  Bell,
  BellRing,
  FileUp,
  Globe2,
  LayoutDashboard,
  type LucideIcon,
  NotebookPen,
  PackageSearch,
  Search,
  SlidersHorizontal,
  SunSnow,
  Telescope,
} from "lucide-react";

export type NavItemId =
  | "dashboard"
  | "research"
  | "opportunities"
  | "products"
  | "seasonal"
  | "markets"
  | "analytics"
  | "trades"
  | "watchlists"
  | "alerts"
  | "import"
  | "settings";

export interface NavItem {
  id: NavItemId;
  url: string;
  icon: LucideIcon;
}

export interface NavGroup {
  id: "research" | "workspace";
  items: NavItem[];
}

/** 画面の一覧。表示名は言語ごとの辞書（messages.nav）で管理する。 */
export const sidebarItems: NavGroup[] = [
  {
    id: "research",
    items: [
      { id: "dashboard", url: "/dashboard/default", icon: LayoutDashboard },
      { id: "research", url: "/dashboard/research", icon: Search },
      { id: "opportunities", url: "/dashboard/opportunities", icon: Telescope },
      { id: "products", url: "/dashboard/products", icon: PackageSearch },
      { id: "seasonal", url: "/dashboard/seasonal", icon: SunSnow },
      { id: "markets", url: "/dashboard/markets", icon: Globe2 },
      { id: "analytics", url: "/dashboard/analytics", icon: BarChart3 },
    ],
  },
  {
    id: "workspace",
    items: [
      { id: "trades", url: "/dashboard/trades", icon: NotebookPen },
      { id: "watchlists", url: "/dashboard/watchlists", icon: Bell },
      { id: "alerts", url: "/dashboard/alerts", icon: BellRing },
      { id: "import", url: "/dashboard/import", icon: FileUp },
      { id: "settings", url: "/dashboard/settings", icon: SlidersHorizontal },
    ],
  },
];
