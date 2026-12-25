"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";

import { z } from "zod";

import type { AuthToken, CategoryTree, CsvImportResult, ResearchRun } from "@/lib/api/types";
import { MAX_CSV_BYTES } from "@/lib/csv-import";
import { researchOptionsSchema, userSettingsSchema } from "@/lib/research";

import { ApiError, api, isDemoMode, SESSION_COOKIE } from "./api";
import { addDemoWatch, removeDemoWatch, runDemoResearch } from "./demo";

/**
 * 画面からの操作。Server Function は誰でも直接呼び出せるため、入力はここで検証し、
 * 権限の判定はバックエンドに任せる（トークンがなければ API が 401 を返す）。
 */

export type ActionError =
  | "unauthorized"
  | "conflict"
  | "notFound"
  | "rateLimited"
  | "invalid"
  | "operatorToken"
  | "operatorDisabled"
  | "unavailable";
export type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: ActionError };

const ERROR_BY_STATUS: Record<number, ActionError> = {
  401: "unauthorized",
  404: "notFound",
  409: "conflict",
  422: "invalid",
  429: "rateLimited",
};

/** 運用 API は、ログインではなく運用トークンで判定する。 */
const OPERATOR_ERROR_BY_STATUS: Record<number, ActionError> = {
  ...ERROR_BY_STATUS,
  401: "operatorToken",
  503: "operatorDisabled",
};

async function run<T>(operation: () => Promise<T>, errorByStatus = ERROR_BY_STATUS): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await operation() };
  } catch (error) {
    if (error instanceof z.ZodError) return { ok: false, error: "invalid" };
    if (error instanceof ApiError && error.status in errorByStatus) {
      return { ok: false, error: errorByStatus[error.status] };
    }
    console.error(error);
    return { ok: false, error: "unavailable" };
  }
}

const credentialsSchema = z.object({ email: z.email().max(320), password: z.string().min(1).max(200) });

async function signIn(path: "/auth/login" | "/auth/register", input: unknown): Promise<ActionResult> {
  return run(async () => {
    const token = await api<AuthToken>(path, { method: "POST", body: credentialsSchema.parse(input) });
    (await cookies()).set(SESSION_COOKIE, token.accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: token.expiresIn,
    });
    revalidatePath("/", "layout");
    return undefined;
  });
}

export async function login(input: { email: string; password: string }): Promise<ActionResult> {
  return signIn("/auth/login", input);
}

export async function register(input: { email: string; password: string }): Promise<ActionResult> {
  return signIn("/auth/register", input);
}

export async function logout(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
  revalidatePath("/", "layout");
}

export async function runResearch(input: unknown): Promise<ActionResult<{ run: ResearchRun; tree: CategoryTree }>> {
  return run(async () => {
    const options = researchOptionsSchema.parse(input);
    if (isDemoMode) return runDemoResearch(options);
    const [research, tree] = await Promise.all([
      api<ResearchRun>("/research", { method: "POST", body: options }),
      api<CategoryTree>("/categories/decompose", { method: "POST", body: { category: options.category } }),
    ]);
    return { run: research, tree };
  });
}

const watchSchema = z.object({ kind: z.enum(["category", "product"]), value: z.string().trim().min(1).max(100) });

export async function addWatch(input: { kind: "category" | "product"; value: string }): Promise<ActionResult> {
  return run(async () => {
    const { kind, value } = watchSchema.parse(input);
    if (isDemoMode) await addDemoWatch(kind, value);
    else await api("/watchlists", { method: "POST", body: { kind, value } });
    revalidatePath("/dashboard/watchlists");
    return undefined;
  });
}

const idSchema = z.number().int().positive();

export async function removeWatch(input: number): Promise<ActionResult> {
  return run(async () => {
    const id = idSchema.parse(input);
    if (isDemoMode) await removeDemoWatch(id);
    else await api(`/watchlists/${id}`, { method: "DELETE" });
    revalidatePath("/dashboard/watchlists");
    return undefined;
  });
}

export async function markAlertRead(input: number): Promise<ActionResult> {
  return run(async () => {
    const id = idSchema.parse(input);
    await api(`/alerts/${id}/read`, { method: "POST" });
    revalidatePath("/dashboard/alerts");
    return undefined;
  });
}

export async function saveSettings(input: unknown): Promise<ActionResult> {
  return run(async () => {
    await api("/settings", { method: "PUT", body: userSettingsSchema.parse(input) });
    // 計算条件は全画面の数値に効く。
    revalidatePath("/dashboard", "layout");
    return undefined;
  });
}

const csvImportSchema = z.object({
  file: z.instanceof(File).refine((file) => file.size <= MAX_CSV_BYTES),
  // ヘッダーに入れるため、印字できる ASCII だけを通す。
  token: z.string().regex(/^[\x21-\x7e]{1,500}$/),
  dryRun: z.enum(["true", "false"]),
  removeDemo: z.enum(["true", "false"]),
});

/** CSV の確認（dryRun）と取り込み。運用トークンは保存せず、この 1 回の呼び出しにだけ使う。 */
export async function importCsv(form: FormData): Promise<ActionResult<CsvImportResult>> {
  return run(async () => {
    const { file, token, dryRun, removeDemo } = csvImportSchema.parse(Object.fromEntries(form));
    const query = new URLSearchParams({ dry_run: dryRun, remove_demo: removeDemo });
    const result = await api<CsvImportResult>(`/ingest/csv?${query}`, { method: "POST", body: file, token });
    if (result.imported > 0) revalidatePath("/dashboard", "layout");
    return result;
  }, OPERATOR_ERROR_BY_STATUS);
}
