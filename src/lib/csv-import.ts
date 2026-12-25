/** 取り込み用 CSV の決まり。バックエンド（backend/app/csv_import.py）と同じ値にする。 */

export const MAX_CSV_BYTES = 500_000;
export const MAX_CSV_ROWS = 1000;

export type CsvColumn =
  | "name"
  | "brand"
  | "category"
  | "japan_price"
  | "china_price"
  | "id"
  | "sub_category"
  | "model"
  | "size"
  | "season"
  | "risk"
  | "match_type"
  | "japan_competitors"
  | "china_competitors"
  | "japan_reviews"
  | "china_reviews"
  | "japan_source"
  | "china_source"
  | "japan_url"
  | "china_url";

interface CsvColumnSpec {
  column: CsvColumn;
  required?: boolean;
  /** 決まった値だけを取る列の選択肢。 */
  values?: string[];
}

export const CSV_COLUMNS: CsvColumnSpec[] = [
  { column: "name", required: true },
  { column: "brand", required: true },
  { column: "category", required: true },
  { column: "japan_price", required: true },
  { column: "china_price", required: true },
  { column: "japan_source" },
  { column: "japan_url" },
  { column: "china_source" },
  { column: "china_url" },
  { column: "sub_category" },
  { column: "model" },
  { column: "size", values: ["S", "M", "L"] },
  { column: "season", values: ["Spring", "Summer", "Autumn", "Winter", "AllYear"] },
  { column: "risk", values: ["Low", "Medium", "High"] },
  { column: "match_type", values: ["EXACT", "MODEL_MATCH", "BRAND_MATCH", "SIMILAR", "OEM_CANDIDATE"] },
  { column: "japan_competitors" },
  { column: "china_competitors" },
  { column: "japan_reviews" },
  { column: "china_reviews" },
  { column: "id" },
];

/** 見出しだけのひな形。先頭の BOM は、Excel に UTF-8 と認識させるために付ける。 */
export const CSV_TEMPLATE_URL = `data:text/csv;charset=utf-8,${encodeURIComponent(
  `\ufeff${CSV_COLUMNS.map(({ column }) => column).join(",")}\r\n`,
)}`;
