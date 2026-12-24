import { notFound } from "next/navigation";

/** 存在しない画面でも、サイドバーを残したまま dashboard/not-found.tsx を出す。 */
export default function UnknownScreen() {
  notFound();
}
