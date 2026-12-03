// Loads the aggregated Olist data and computes totals for any set of filters.
// Every measure in the file is additive, so totals stay exact after filtering.

export type Dim = "month" | "state" | "category" | "bucket" | "payment";

export interface Dataset {
  dims: Record<Dim, string[]>;
  rows: number;
  col: Record<string, Int32Array | Float64Array>;
}

export interface Filters {
  from: number; // month index, inclusive
  to: number; // month index, inclusive
  state: number | null;
  category: number | null;
  bucket: number | null;
  payment: number | null;
}

export interface Totals {
  orders: number;
  revenue: number;
  late: number;
  reviewSum: number;
  reviewN: number;
  lowReviewN: number;
}

export type MetricKey = "revenue" | "orders" | "aov" | "late" | "review";

export interface Metric {
  key: MetricKey;
  label: string;
  value: (t: Totals) => number | null;
  format: (v: number) => string;
  short: (v: number) => string;
  isRate: boolean;
  /** Fewer orders than this and the rate is too noisy to rank. */
  minOrders: number;
}

const brl = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const int = new Intl.NumberFormat("en-US");

function compactMoney(p: string, v: number): string {
  const sign = v < 0 ? "-" : "";
  const a = Math.abs(v);
  if (a >= 1e9) return `${sign}${p}${(a / 1e9).toFixed(2)}B`;
  if (a >= 1e6) return `${sign}${p}${(a / 1e6).toFixed(2)}M`;
  if (a >= 1e4) return `${sign}${p}${(a / 1e3).toFixed(0)}k`;
  if (a >= 1e3) return `${sign}${p}${(a / 1e3).toFixed(1)}k`;
  return `${sign}${p}${a.toFixed(0)}`;
}

/** Metrics with a currency prefix: "R$" for Olist, none for a user file (its currency is unknown). */
export function makeMetrics(p: string): Metric[] {
  const compactBRL = (v: number) => compactMoney(p, v);
  return [
  {
    key: "revenue",
    label: "Revenue",
    value: (t) => t.revenue,
    format: compactBRL,
    short: compactBRL,
    isRate: false,
    minOrders: 0,
  },
  {
    key: "orders",
    label: "Orders",
    value: (t) => t.orders,
    format: (v) => int.format(v),
    short: (v) => (v >= 1e4 ? `${(v / 1e3).toFixed(1)}k` : int.format(v)),
    isRate: false,
    minOrders: 0,
  },
  {
    key: "aov",
    label: "Average order",
    value: (t) => (t.orders ? t.revenue / t.orders : null),
    format: (v) => `${p}${brl.format(v)}`,
    short: (v) => `${p}${v.toFixed(0)}`,
    isRate: true,
    minOrders: 30,
  },
  {
    key: "late",
    label: "Arrived late",
    value: (t) => (t.orders ? (100 * t.late) / t.orders : null),
    format: (v) => `${v.toFixed(1)}%`,
    short: (v) => `${v.toFixed(1)}%`,
    isRate: true,
    minOrders: 30,
  },
  {
    key: "review",
    label: "Average review",
    value: (t) => (t.reviewN ? t.reviewSum / t.reviewN : null),
    format: (v) => v.toFixed(2),
    short: (v) => v.toFixed(2),
    isRate: true,
    minOrders: 30,
  },
  ];
}

export const METRICS = makeMetrics("R$");
export const metricByKey = Object.fromEntries(METRICS.map((m) => [m.key, m])) as Record<MetricKey, Metric>;

export async function loadDataset(url: string): Promise<Dataset> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Could not load ${url} (${res.status})`);
  const raw = await res.json();
  const col: Dataset["col"] = {};
  for (const name of raw.columns as string[]) {
    const values = raw.data[name] as number[];
    col[name] = name === "revenue_cents" ? Float64Array.from(values) : Int32Array.from(values);
  }
  return { dims: raw.dims, rows: col.orders.length, col };
}

function emptyTotals(): Totals {
  return { orders: 0, revenue: 0, late: 0, reviewSum: 0, reviewN: 0, lowReviewN: 0 };
}

function add(t: Totals, d: Dataset, i: number) {
  const c = d.col;
  t.orders += c.orders[i];
  t.revenue += c.revenue_cents[i] / 100;
  t.late += c.late[i];
  t.reviewSum += c.review_sum[i];
  t.reviewN += c.review_n[i];
  t.lowReviewN += c.low_review_n[i];
}

function matches(d: Dataset, i: number, f: Filters, ignore?: Dim): boolean {
  const c = d.col;
  const m = c.month[i];
  if (ignore !== "month" && (m < f.from || m > f.to)) return false;
  if (ignore !== "state" && f.state !== null && c.state[i] !== f.state) return false;
  if (ignore !== "category" && f.category !== null && c.category[i] !== f.category) return false;
  if (ignore !== "bucket" && f.bucket !== null && c.bucket[i] !== f.bucket) return false;
  if (ignore !== "payment" && f.payment !== null && c.payment[i] !== f.payment) return false;
  return true;
}

export function total(d: Dataset, f: Filters): Totals {
  const t = emptyTotals();
  for (let i = 0; i < d.rows; i++) if (matches(d, i, f)) add(t, d, i);
  return t;
}

/** Totals per value of one dimension. The filter on that dimension itself is ignored,
 * so the selected row can be shown next to the others. */
export function breakdown(d: Dataset, f: Filters, dim: Dim): Totals[] {
  const out = d.dims[dim].map(emptyTotals);
  const key = d.col[dim];
  for (let i = 0; i < d.rows; i++) if (matches(d, i, f, dim)) add(out[key[i]], d, i);
  return out;
}

/** Monthly totals inside the selected period. */
export function monthly(d: Dataset, f: Filters): Totals[] {
  const all = breakdown(d, f, "month");
  return all.slice(f.from, f.to + 1);
}
