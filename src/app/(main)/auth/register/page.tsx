import { pageMetadata } from "@/server/metadata";

import { AuthForm } from "../_components/auth-form";

export const generateMetadata = () => pageMetadata((m) => m.account.registerTitle);

export default function Page() {
  return <AuthForm mode="register" />;
}
