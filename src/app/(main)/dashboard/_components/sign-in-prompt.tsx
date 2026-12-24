"use client";

import Link from "next/link";

import { LogIn } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/use-i18n";

import { StateMessage } from "./state-message";

export function SignInPrompt() {
  const { m } = useI18n();

  return (
    <StateMessage description={m.account.signInRequiredDescription} icon={LogIn} title={m.account.signInRequired}>
      <Button asChild>
        <Link href="/auth/login">{m.account.login}</Link>
      </Button>
    </StateMessage>
  );
}
