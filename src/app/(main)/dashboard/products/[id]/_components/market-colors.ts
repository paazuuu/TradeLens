/**
 * 市場ごとの線の色。背景との対比と、色覚の違いによる見分けやすさを確認済みの組み合わせ。
 * 画面が変わっても、日本は青・中国は赤系で統一する。
 */
export const MARKET_COLORS = {
  JP: { light: "var(--color-blue-600)", dark: "var(--color-blue-500)" },
  CN: { light: "var(--color-rose-600)", dark: "var(--color-rose-500)" },
};
