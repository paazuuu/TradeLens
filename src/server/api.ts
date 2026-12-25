import "server-only";

import { cookies } from "next/headers";

/**
 * バックエンド API の呼び出し。すべて Next.js のサーバー側で行い、ログイントークンをブラウザの JavaScript に渡さない。
 *
 * API_URL が未設定ならデモモードになり、src/data/demo.json の架空データを表示する。設定されているのに
 * API へ届かないときは、デモデータで埋めずにエラーを表示する（古い・架空の価格を本物と誤認させないため）。
 */

const API_URL = (process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/+$/, "");
const TIMEOUT_MS = 90_000;

export const SESSION_COOKIE = "tradelens_session";

export const isDemoMode = API_URL === "";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    path: string,
  ) {
    super(`API responded ${status} for ${path}`);
    this.name = "ApiError";
  }
}

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  /** オブジェクトは JSON、Blob はそのままの内容で送る。 */
  body?: unknown;
  /** ログイン中のユーザーの代わりに使うトークン（運用 API 用）。 */
  token?: string;
}

export async function api<T>(
  path: string,
  { method = "GET", body, token: givenToken }: RequestOptions = {},
): Promise<T> {
  const token = givenToken ?? (await cookies()).get(SESSION_COOKIE)?.value;
  const isRaw = body instanceof Blob;
  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      ...(body === undefined || isRaw ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined || isRaw ? body : JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new ApiError(response.status, path);
  return (response.status === 204 ? undefined : await response.json()) as T;
}
