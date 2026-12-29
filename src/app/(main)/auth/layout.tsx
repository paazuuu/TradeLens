import type { ReactNode } from "react";

import { redirect } from "next/navigation";

import { isDemoMode } from "@/server/api";
import { getUser } from "@/server/data";

import { LanguageSwitcher } from "../dashboard/_components/header/language-switcher";
import { DemoNotice } from "./_components/demo-notice";

export default async function AuthLayout({ children }: Readonly<{ children: ReactNode }>) {
  const user = await getUser().catch(() => null);
  if (user) redirect("/dashboard/default");

  return (
    <main className="relative flex min-h-dvh items-center justify-center bg-background p-4">
      <div className="absolute top-4 right-4">
        <LanguageSwitcher />
      </div>
      <div className="w-full max-w-sm">{isDemoMode ? <DemoNotice /> : children}</div>
    </main>
  );
}
