"use client";

import * as React from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { zodResolver } from "@hookform/resolvers/zod";
import { LockOpen } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import type { AuthPolicy } from "@/lib/api/types";
import type { Messages } from "@/lib/i18n/messages";
import { useI18n } from "@/lib/i18n/use-i18n";
import { type ActionError, login, register } from "@/server/actions";

import { useCanKeepSession } from "./use-can-keep-session";

type AuthMode = "login" | "register";

interface AuthValues {
  email: string;
  password: string;
  confirmPassword: string;
  operatorToken: string;
}

const MIN_PASSWORD_LENGTH = 8;

function buildSchema(mode: AuthMode, needsToken: boolean, a: Messages["account"]): z.ZodType<AuthValues, AuthValues> {
  const base = z.object({
    email: z.email({ message: a.invalidEmail }),
    // ログイン時は長さを問わない（既存の短いパスワードでも入れるように）。
    password: z.string().min(mode === "register" ? MIN_PASSWORD_LENGTH : 1, { message: a.passwordTooShort }),
    confirmPassword: z.string(),
    operatorToken: z.string().min(needsToken ? 1 : 0, { message: a.operatorTokenRequired }),
  });
  return base.refine((values) => mode === "login" || values.password === values.confirmPassword, {
    message: a.passwordMismatch,
    path: ["confirmPassword"],
  });
}

function errorText(mode: AuthMode, error: ActionError, m: Messages): string {
  return mode === "login" && error === "unauthorized" ? m.account.wrongCredentials : m.errors[error];
}

function descriptionText(mode: AuthMode, isPrivate: boolean, a: Messages["account"]): string {
  if (mode === "login") return isPrivate ? a.privateLoginDescription : a.loginDescription;
  return isPrivate ? a.privateRegisterDescription : a.registerDescription;
}

/** ログインと登録で共通のフォーム。所有者だけが使う設定では、登録に運用トークンも求める。 */
export function AuthForm({ mode, policy }: { mode: AuthMode; policy: AuthPolicy }) {
  const { m } = useI18n();
  const a = m.account;
  const router = useRouter();
  const canKeepSession = useCanKeepSession();
  const needsToken = mode === "register" && policy.loginRequired;
  const [submitError, setSubmitError] = React.useState<ActionError | null>(null);
  const form = useForm<AuthValues>({
    resolver: zodResolver(buildSchema(mode, needsToken, a)),
    defaultValues: { email: "", password: "", confirmPassword: "", operatorToken: "" },
  });
  const { isSubmitting } = form.formState;

  async function onSubmit({ email, password, operatorToken }: AuthValues) {
    setSubmitError(null);
    const result = await (mode === "login"
      ? login({ email, password })
      : register({ email, password, operatorToken: needsToken ? operatorToken : undefined }));
    if (result.ok) router.push("/dashboard/default");
    else setSubmitError(result.error);
  }

  const fields = [
    { name: "email", label: a.email, type: "email", autoComplete: "email" },
    {
      name: "password",
      label: a.password,
      type: "password",
      autoComplete: mode === "login" ? "current-password" : "new-password",
    },
    ...(mode === "register"
      ? ([
          { name: "confirmPassword", label: a.confirmPassword, type: "password", autoComplete: "new-password" },
        ] as const)
      : []),
    ...(needsToken
      ? ([{ name: "operatorToken", label: a.operatorToken, type: "password", autoComplete: "off" }] as const)
      : []),
  ] as const;

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h1>{mode === "login" ? a.loginTitle : a.registerTitle}</h1>
        </CardTitle>
        <CardDescription>{descriptionText(mode, policy.loginRequired, a)}</CardDescription>
      </CardHeader>
      <CardContent>
        <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
          <FieldGroup>
            {canKeepSession ? null : (
              <Alert variant="destructive">
                <LockOpen />
                <AlertTitle>{a.httpsRequired}</AlertTitle>
                <AlertDescription>{a.httpsRequiredDescription}</AlertDescription>
              </Alert>
            )}
            {fields.map((item) => (
              <Controller
                control={form.control}
                key={item.name}
                name={item.name}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={item.name}>{item.label}</FieldLabel>
                    <Input
                      {...field}
                      aria-invalid={fieldState.invalid}
                      autoComplete={item.autoComplete}
                      id={item.name}
                      type={item.type}
                    />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
            ))}
            {submitError ? <FieldError>{errorText(mode, submitError, m)}</FieldError> : null}
            <Button disabled={isSubmitting || !canKeepSession} type="submit">
              {isSubmitting ? <Spinner data-icon="inline-start" /> : null}
              {mode === "login" ? a.login : a.register}
            </Button>
          </FieldGroup>
        </form>
      </CardContent>
      {mode === "register" || policy.canRegister ? (
        <CardFooter>
          <p className="text-muted-foreground text-sm">
            {mode === "login" ? a.noAccount : a.haveAccount}{" "}
            <Link
              className="text-foreground underline underline-offset-4"
              href={mode === "login" ? "/auth/register" : "/auth/login"}
            >
              {mode === "login" ? a.register : a.login}
            </Link>
          </p>
        </CardFooter>
      ) : null}
    </Card>
  );
}
