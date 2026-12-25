import * as React from "react";

const neverChanges = () => () => undefined;

/**
 * ログイン情報を保存できる接続か。本番のセッション Cookie は Secure 属性付きなので、
 * localhost 以外を HTTP で開くとブラウザが捨てる（src/server/actions.ts の startSession）。
 */
export function useCanKeepSession(): boolean {
  return React.useSyncExternalStore(
    neverChanges,
    () => process.env.NODE_ENV !== "production" || window.isSecureContext,
    () => true,
  );
}
