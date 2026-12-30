import * as React from "react";

/** 開いたボタンを覚えておき、ダイアログを閉じたらそこへフォーカスを戻す。DialogTrigger を使わずに開くとき用。 */
export function useReturnFocus() {
  const opener = React.useRef<Element | null>(null);
  return {
    onOpenAutoFocus: () => {
      opener.current = document.activeElement;
    },
    onCloseAutoFocus: (event: Event) => {
      event.preventDefault();
      if (opener.current instanceof HTMLElement) opener.current.focus();
    },
  };
}
