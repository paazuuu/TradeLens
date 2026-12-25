import { redirect } from "next/navigation";

import { isDemoMode } from "@/server/api";
import { getAuthPolicy } from "@/server/data";
import { pageMetadata } from "@/server/metadata";

import { AuthForm } from "../_components/auth-form";

export const generateMetadata = () => pageMetadata((m) => m.account.registerTitle);

export default async function Page() {
  const policy = await getAuthPolicy();
  if (!policy.canRegister && !isDemoMode) redirect("/auth/login");
  return <AuthForm mode="register" policy={policy} />;
}
