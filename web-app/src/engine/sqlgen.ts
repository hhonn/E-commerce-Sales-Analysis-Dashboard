// Writes the SQL behind every panel. The same queries run on the Olist orders table and on
// any file the user loads, because both are turned into one `orders` table with fixed columns:
//   order_id, order_date, amount, category, region, customer_id, payment,
//   delivered_date, promised_date, review_score
// The text is shown to people under each panel, so it is formatted to be read.

export type PanelDim = "category" | "region" | "payment" | "bucket";

export interface SqlFilters {
  from: string; // 'YYYY-MM'
  to: string; // 'YYYY-MM'
  category: string | null;
  region: string | null;
  payment: string | null;
  bucket: string | null;
}

export const BUCKETS = ["10+ days early", "1-9 days early", "On the estimated day", "1-7 days late", "8+ days late"];

// Days between the promised date and the day it arrived; negative = early.
const BUCKET_CTE = `WITH o AS (
  SELECT
    *,
    CASE
      WHEN delivered_date IS NULL OR promised_date IS NULL THEN NULL
      WHEN delivered_date - promised_date <= -10 THEN '10+ days early'
      WHEN delivered_date - promised_date <    0 THEN '1-9 days early'
      WHEN delivered_date - promised_date =    0 THEN 'On the estimated day'
      WHEN delivered_date - promised_date <=   7 THEN '1-7 days late'
      ELSE '8+ days late'
    END AS delivery_timing
  FROM orders
)
`;

/** Lines like "  expr   AS alias", with the AS keywords lined up. */
function columns(list: [string, string][]): string {
  // Line up AS for the short expressions; a very long one just gets a single space.
  const width = Math.min(Math.max(...list.map(([e]) => e.length)), 42) + 2;
  return list.map(([e, a]) => (e === a ? `  ${e}` : `  ${e.length >= width ? `${e} ` : e.padEnd(width)}AS ${a}`)).join(",\n");
}

const MEASURES: [string, string][] = [
  ["COUNT(DISTINCT order_id)", "orders"],
  ["ROUND(SUM(amount), 2)", "revenue"],
  ["COUNT(DISTINCT order_id) FILTER (WHERE delivered_date > promised_date)", "late"],
  ["SUM(review_score)", "review_sum"],
  ["COUNT(review_score)", "review_n"],
  ["COUNT(*) FILTER (WHERE review_score <= 2)", "low_review_n"],
];

export const quote = (v: string) => `'${v.replace(/'/g, "''")}'`;

function nextMonth(ym: string) {
  const [y, m] = ym.split("-").map(Number);
  return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
}

function conditions(f: SqlFilters, ignore?: PanelDim): string[] {
  const parts = [`order_date >= DATE ${quote(`${f.from}-01`)}`, `order_date <  DATE ${quote(`${nextMonth(f.to)}-01`)}`];
  if (ignore !== "category" && f.category !== null) parts.push(`category = ${quote(f.category)}`);
  if (ignore !== "region" && f.region !== null) parts.push(`region = ${quote(f.region)}`);
  if (ignore !== "payment" && f.payment !== null) parts.push(`payment = ${quote(f.payment)}`);
  if (ignore !== "bucket" && f.bucket !== null) parts.push(`delivery_timing = ${quote(f.bucket)}`);
  return parts;
}

/** FROM and WHERE, adding the delivery_timing column only when the query needs it. */
function fromWhere(f: SqlFilters, extra: string[] = [], ignore?: PanelDim, needBuckets = false) {
  const conds = [...conditions(f, ignore), ...extra];
  const usesBuckets = needBuckets || conds.some((c) => c.startsWith("delivery_timing"));
  return {
    prefix: usesBuckets ? BUCKET_CTE : "",
    body: `FROM ${usesBuckets ? "o" : "orders"}\nWHERE ${conds.join("\n  AND ")}`,
  };
}

export function sqlTotals(f: SqlFilters) {
  const { prefix, body } = fromWhere(f);
  return `${prefix}SELECT\n${columns(MEASURES)}\n${body}`;
}

export function sqlMonthly(f: SqlFilters) {
  const { prefix, body } = fromWhere(f);
  return `${prefix}SELECT\n${columns([["STRFTIME(order_date, '%Y-%m')", "month"], ...MEASURES])}\n${body}\nGROUP BY month\nORDER BY month`;
}

export function sqlBreakdown(f: SqlFilters, dim: PanelDim) {
  const col = dim === "bucket" ? "delivery_timing" : dim;
  const { prefix, body } = fromWhere(f, [`${col} IS NOT NULL`], dim, dim === "bucket");
  return `${prefix}SELECT\n${columns([[col, col], ...MEASURES])}\n${body}\nGROUP BY ${col}\nORDER BY revenue DESC`;
}
