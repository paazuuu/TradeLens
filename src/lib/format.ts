const jpyFormatter = new Intl.NumberFormat("ja-JP", { style: "currency", currency: "JPY", maximumFractionDigits: 0 });

/** 円建て金額を「￥12,800」形式にする。 */
export function formatJpy(value: number): string {
  return jpyFormatter.format(value);
}

const cnyFormatter = new Intl.NumberFormat("ja-JP", { maximumFractionDigits: 2 });

/** 人民元の金額を「18.5 CNY」形式にする。円記号と紛れないよう通貨コードで示す。 */
export function formatCny(value: number): string {
  return `${cnyFormatter.format(value)} CNY`;
}

/** 比率（0.38）を「38%」形式にする。 */
export function formatPercent(ratio: number, fractionDigits = 0): string {
  return `${(ratio * 100).toFixed(fractionDigits)}%`;
}

/** 取得元が返さなかった値は「—」で示す。0 とは区別する。 */
export function formatCount(value: number | null): string {
  return value === null ? "—" : value.toLocaleString("ja-JP");
}

const dateFormatter = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Tokyo" });

/** 日時を日本時間の「2026-12-24」形式にする。サーバーとブラウザで同じ結果になる。 */
export function formatDate(iso: string): string {
  return dateFormatter.format(new Date(iso));
}
