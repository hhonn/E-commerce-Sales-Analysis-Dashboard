// Turns a user's file into the standard `orders` table.

import { exec, query, queryObjects, registerFile } from "./duck";
import { quote } from "./sqlgen";

export type Field =
  | "order_date"
  | "amount"
  | "order_id"
  | "category"
  | "region"
  | "customer_id"
  | "payment"
  | "delivered_date"
  | "promised_date"
  | "review_score";

export interface FieldInfo {
  key: Field;
  label: string;
  help: string;
  required?: boolean;
  kind: "date" | "number" | "text";
  hints: RegExp;
}

export const FIELDS: FieldInfo[] = [
  { key: "order_date", label: "Order date", help: "When the order was placed", required: true, kind: "date",
    hints: /(order|purchase|created|sale|invoice|transaction).*(date|time)|^date$|^วันที่|วันที่สั่ง|^time|timestamp/i },
  { key: "amount", label: "Amount", help: "Money from the order or line", required: true, kind: "number",
    hints: /amount|total|revenue|sales|price|value|ยอด|ราคา|จำนวนเงิน|baht|thb/i },
  { key: "order_id", label: "Order ID", help: "Rows with the same ID count as one order", kind: "text",
    hints: /order.?(id|no|number)|invoice|receipt|transaction.?id|เลขที่|หมายเลขคำสั่ง/i },
  { key: "category", label: "Category", help: "Product group", kind: "text",
    hints: /categ|หมวด|ประเภท|product.?type|department|group/i },
  { key: "region", label: "Region", help: "State, province, city or country", kind: "text",
    hints: /state|province|region|city|country|จังหวัด|ภาค|เขต|area/i },
  { key: "customer_id", label: "Customer ID", help: "Needed for repeat-customer queries", kind: "text",
    hints: /customer|client|buyer|member|ลูกค้า|ผู้ซื้อ/i },
  { key: "payment", label: "Payment method", help: "Card, cash, transfer…", kind: "text",
    hints: /pay|ชำระ|ช่องทางการจ่าย/i },
  { key: "delivered_date", label: "Delivered date", help: "When the customer got it", kind: "date",
    hints: /deliver|ส่งถึง|received|arriv/i },
  { key: "promised_date", label: "Promised date", help: "Delivery date given at checkout", kind: "date",
    hints: /estimat|promis|expected|due|กำหนดส่ง/i },
  { key: "review_score", label: "Review score", help: "Rating from the customer", kind: "number",
    hints: /review|rating|score|stars|คะแนน|รีวิว/i },
];

export type Mapping = Partial<Record<Field, string>>;

export interface RawColumn {
  name: string;
  type: string;
}

export interface LoadedFile {
  name: string;
  rows: number;
  columns: RawColumn[];
  preview: unknown[][];
}

export type Encoding = "auto" | "utf-8" | "windows-874" | "utf-16le";

// ---------- Reading the file ----------

function decode(bytes: Uint8Array, encoding: Encoding): { text: string; used: string } {
  if (encoding !== "auto") return { text: new TextDecoder(encoding).decode(bytes), used: encoding };
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return { text: new TextDecoder("utf-16le").decode(bytes), used: "utf-16le" };
  try {
    return { text: new TextDecoder("utf-8", { fatal: true }).decode(bytes), used: "utf-8" };
  } catch {
    // Thai CSV files saved from older Excel are usually Windows-874 (TIS-620).
    return { text: new TextDecoder("windows-874").decode(bytes), used: "windows-874" };
  }
}

function toCsv(rows: unknown[][]): string {
  const cell = (v: unknown) => {
    if (v === null || v === undefined) return "";
    const s = v instanceof Date ? v.toISOString().slice(0, 10) : String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return rows.map((r) => r.map(cell).join(",")).join("\n");
}

export async function loadUserFile(file: File, encoding: Encoding = "auto"): Promise<LoadedFile & { encoding: string }> {
  let csvText: string;
  let used = "utf-8";
  if (/\.xlsx$/i.test(file.name)) {
    const { readSheet } = await import("read-excel-file/browser");
    const rows = (await readSheet(file)) as unknown[][]; // first sheet
    csvText = toCsv(rows);
  } else if (/\.(csv|tsv|txt)$/i.test(file.name)) {
    const d = decode(new Uint8Array(await file.arrayBuffer()), encoding);
    csvText = d.text.replace(/^﻿/, "");
    used = d.used;
  } else {
    throw new Error("Use a .csv or .xlsx file.");
  }
  await registerFile("upload.csv", new TextEncoder().encode(csvText));
  await exec(`CREATE OR REPLACE TABLE raw AS SELECT * FROM read_csv('upload.csv', header = true, sample_size = -1, all_varchar = false)`);
  const columns = await queryObjects<{ column_name: string; column_type: string }>(`DESCRIBE raw`);
  const [{ n }] = await queryObjects<{ n: number }>(`SELECT COUNT(*)::INTEGER AS n FROM raw`);
  if (!n) throw new Error("The file has a header row but no data rows.");
  const preview = await query(`SELECT * FROM raw LIMIT 5`);
  return {
    name: file.name,
    rows: n,
    columns: columns.map((c) => ({ name: c.column_name, type: c.column_type })),
    preview: preview.rows,
    encoding: used,
  };
}

// ---------- Guessing the mapping ----------

const ident = (name: string) => `"${name.replace(/"/g, '""')}"`;

export function guessMapping(columns: RawColumn[]): Mapping {
  const taken = new Set<string>();
  const mapping: Mapping = {};
  // Required fields first so they get the best match.
  for (const f of FIELDS) {
    const candidates = columns.filter((c) => !taken.has(c.name) && f.hints.test(c.name));
    const typed = candidates.find((c) =>
      f.kind === "date" ? /DATE|TIMESTAMP/.test(c.type) : f.kind === "number" ? /INT|DOUBLE|DECIMAL|FLOAT/.test(c.type) : true,
    );
    const pick = typed ?? candidates[0];
    if (pick) {
      mapping[f.key] = pick.name;
      taken.add(pick.name);
    }
  }
  if (!mapping.order_date) {
    const d = columns.find((c) => !taken.has(c.name) && /DATE|TIMESTAMP/.test(c.type));
    if (d) mapping.order_date = d.name;
  }
  if (!mapping.amount) {
    const a = columns.find((c) => !taken.has(c.name) && /DOUBLE|DECIMAL|FLOAT/.test(c.type));
    if (a) mapping.amount = a.name;
  }
  return mapping;
}

// ---------- Parsing values ----------

const DATE_FORMATS = ["%Y-%m-%d", "%d/%m/%Y", "%m/%d/%Y", "%d-%m-%Y", "%Y/%m/%d", "%d.%m.%Y", "%d/%m/%y", "%m/%d/%y"];

/** SQL that turns a column into a DATE. For text it picks the format that parses most rows.
 * Years above 2400 are Thai Buddhist years and are moved back 543 years. */
async function dateExpr(col: string, type: string): Promise<{ expr: string; note?: string }> {
  const c = ident(col);
  const be = (e: string) =>
    `(CASE WHEN YEAR(${e}) > 2400 THEN ${e} - INTERVAL 543 YEAR ELSE ${e} END)::DATE`;
  if (/DATE|TIMESTAMP/.test(type)) return { expr: be(`${c}::DATE`) };
  const counts = await queryObjects<Record<string, number>>(
    `SELECT ${DATE_FORMATS.map(
      (fmt, i) => `COUNT(TRY_STRPTIME(TRIM(SPLIT_PART(${c}::VARCHAR, ' ', 1)), ${quote(fmt)}))::INTEGER AS f${i}`,
    ).join(", ")} FROM raw`,
  );
  const scores = DATE_FORMATS.map((_, i) => counts[0][`f${i}`] ?? 0);
  const best = scores.indexOf(Math.max(...scores));
  if (scores[best] === 0) return { expr: `NULL::DATE`, note: `No dates could be read from "${col}".` };
  const fmt = DATE_FORMATS[best];
  return {
    expr: be(`TRY_STRPTIME(TRIM(SPLIT_PART(${c}::VARCHAR, ' ', 1)), ${quote(fmt)})`),
    note: `Read "${col}" as ${fmt.replace(/%/g, "").replace(/([dmYy])/g, (m) => ({ d: "DD", m: "MM", Y: "YYYY", y: "YY" })[m] ?? m)}.`,
  };
}

function numberExpr(col: string, type: string) {
  const c = ident(col);
  if (/INT|DOUBLE|DECIMAL|FLOAT|HUGEINT/.test(type)) return `${c}::DOUBLE`;
  // "฿1,250.50", "1,250 THB", "R$ 99,90" style text: keep digits, dot, minus.
  return `TRY_CAST(REGEXP_REPLACE(${c}::VARCHAR, '[^0-9.\\-]', '', 'g') AS DOUBLE)`;
}

export interface BuildResult {
  rows: number;
  dropped: number;
  notes: string[];
  sql: string;
}

export async function buildOrdersTable(file: LoadedFile, mapping: Mapping): Promise<BuildResult> {
  if (!mapping.order_date || !mapping.amount) throw new Error("Choose the order date and amount columns.");
  const type = (name?: string) => file.columns.find((c) => c.name === name)?.type ?? "VARCHAR";
  const notes: string[] = [];
  const dates: Record<string, string> = {};
  for (const key of ["order_date", "delivered_date", "promised_date"] as const) {
    const col = mapping[key];
    if (!col) {
      dates[key] = "NULL::DATE";
      continue;
    }
    const d = await dateExpr(col, type(col));
    dates[key] = d.expr;
    if (d.note) notes.push(d.note);
  }
  const text = (key: Field) => (mapping[key] ? `NULLIF(TRIM(${ident(mapping[key]!)}::VARCHAR), '')` : "NULL::VARCHAR");
  const sql = `CREATE OR REPLACE TABLE orders AS
SELECT * FROM (
  SELECT
    ${mapping.order_id ? `${ident(mapping.order_id)}::VARCHAR` : "ROW_NUMBER() OVER ()::VARCHAR"} AS order_id,
    ${dates.order_date} AS order_date,
    ${numberExpr(mapping.amount, type(mapping.amount))} AS amount,
    ${text("category")} AS category,
    ${text("region")} AS region,
    ${text("customer_id")} AS customer_id,
    ${text("payment")} AS payment,
    ${dates.delivered_date} AS delivered_date,
    ${dates.promised_date} AS promised_date,
    ${mapping.review_score ? numberExpr(mapping.review_score, type(mapping.review_score)) : "NULL::DOUBLE"} AS review_score
  FROM raw
)
WHERE order_date IS NOT NULL AND amount IS NOT NULL`;
  await dropOrders();
  await exec(sql);
  const [{ n }] = await queryObjects<{ n: number }>(`SELECT COUNT(*)::INTEGER AS n FROM orders`);
  if (!n) throw new Error("No rows had both a readable date and amount. Check the two columns you picked.");
  return { rows: n, dropped: file.rows - n, notes, sql };
}

async function dropOrders() {
  // `orders` is a view for Olist and a table for user files.
  await exec(`DROP TABLE IF EXISTS orders`).catch(() => undefined);
  await exec(`DROP VIEW IF EXISTS orders`).catch(() => undefined);
}

export async function pointOrdersAtOlist() {
  await dropOrders();
  await exec(`CREATE VIEW orders AS SELECT * FROM olist_orders`);
}
