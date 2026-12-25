import { getAuthPolicy } from "@/server/data";
import { pageMetadata } from "@/server/metadata";

import { AuthForm } from "../_components/auth-form";

export const generateMetadata = () => pageMetadata((m) => m.account.loginTitle);

export default async function Page() {
  const policy = await getAuthPolicy();
  return <AuthForm mode="login" policy={policy} />;
}
