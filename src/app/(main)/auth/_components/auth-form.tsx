"use client";

import * as React from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import type { Messages } from "@/lib/i18n/messages";
import { useI18n } from "@/lib/i18n/use-i18n";
import { type ActionError, login, register } from "@/server/actions";

type AuthMode = "login" | "register";

interface AuthValues {
  email: string;
  password: string;
  confirmPassword: string;
}

const MIN_PASSWORD_LENGTH = 8;

function buildSchema(mode: AuthMode, a: Messages["account"]): z.ZodType<AuthValues, AuthValues> {
  const base = z.object({
    email: z.email({ message: a.invalidEmail }),
    // ログイン時は長さを問わない（既存の短いパスワードでも入れるように）。
    password: z.string().min(mode === "register" ? MIN_PASSWORD_LENGTH : 1, { message: a.passwordTooShort }),
    confirmPassword: z.string(),
  });
  return base.refine((values) => mode === "login" || values.password === values.confirmPassword, {
    message: a.passwordMismatch,
    path: ["confirmPassword"],
  });
}

function errorText(mode: AuthMode, error: ActionError, m: Messages): string {
  return mode === "login" && error === "unauthorized" ? m.account.wrongCredentials : m.errors[error];
}

/** ログインと登録で共通のフォーム。 */
export function AuthForm({ mode }: { mode: AuthMode }) {
  const { m } = useI18n();
  const a = m.account;
  const router = useRouter();
  const [submitError, setSubmitError] = React.useState<ActionError | null>(null);
  const form = useForm<AuthValues>({
    resolver: zodResolver(buildSchema(mode, a)),
    defaultValues: { email: "", password: "", confirmPassword: "" },
  });
  const { isSubmitting } = form.formState;

  async function onSubmit({ email, password }: AuthValues) {
    setSubmitError(null);
    const result = await (mode === "login" ? login : register)({ email, password });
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
  ] as const;

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h1>{mode === "login" ? a.loginTitle : a.registerTitle}</h1>
        </CardTitle>
        <CardDescription>{mode === "login" ? a.loginDescription : a.registerDescription}</CardDescription>
      </CardHeader>
      <CardContent>
        <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
          <FieldGroup>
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
            <Button disabled={isSubmitting} type="submit">
              {isSubmitting ? <Spinner data-icon="inline-start" /> : null}
              {mode === "login" ? a.login : a.register}
            </Button>
          </FieldGroup>
        </form>
      </CardContent>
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
    </Card>
  );
}
