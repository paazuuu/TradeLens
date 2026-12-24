import "server-only";

import type { Metadata } from "next";

import { type Messages, messages } from "@/lib/i18n/messages";

import { getPreference } from "./server-actions";

/** 表示言語に合わせたページタイトル。 */
export async function pageMetadata(title: (m: Messages) => string): Promise<Metadata> {
  return { title: title(messages[await getPreference("locale")]) };
}
