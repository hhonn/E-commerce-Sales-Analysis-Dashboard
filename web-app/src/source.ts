// One shape for the dashboard, whatever the data source:
//  - Olist: computed in JS from the pre-aggregated file (fast first view)
//  - a user file: computed by DuckDB with the SQL from engine/sqlgen.ts

import { breakdown, monthly, total, type Dataset, type Filters as CubeFilters, type Totals } from "./data";
import { queryObjects } from "./engine/duck";
import { BUCKETS, sqlBreakdown, sqlMonthly, sqlTotals, type PanelDim, type SqlFilters } from "./engine/sqlgen";

export interface DashDims {
  month: string[];
  category: string[];
  region: string[];
  payment: string[];
  bucket: string[];
}

export interface Caps {
  category: boolean;
  region: boolean;
  payment: boolean;
  delivery: boolean;
  review: boolean;
  customer: boolean;
  /** Region values are Brazilian state codes, so the tile map can be drawn. */
  brazil: boolean;
}

export interface DashFilters {
  from: number;
  to: number;
  category: number | null;
  region: number | null;
  payment: number | null;
  bucket: number | null;
}

export interface DashView {
  totals: Totals;
  months: Totals[];
  category: Totals[];
  region: Totals[];
  payment: Totals[];
  bucket: Totals[];
}

export const BRAZIL_STATES = new Set(
  "AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(" "),
);

export function toSqlFilters(d: DashDims, f: DashFilters): SqlFilters {
  const pick = (dim: keyof Omit<DashDims, "month">, i: number | null) => (i === null ? null : d[dim][i]);
  return {
    from: d.month[f.from],
    to: d.month[f.to],
    category: pick("category", f.category),
    region: pick("region", f.region),
    payment: pick("payment", f.payment),
    bucket: pick("bucket", f.bucket),
  };
}

// ---------- Olist (pre-aggregated) ----------

export function olistDims(ds: Dataset): DashDims {
  return {
    month: ds.dims.month,
    category: ds.dims.category,
    region: ds.dims.state,
    payment: ds.dims.payment,
    bucket: ds.dims.bucket,
  };
}

export const OLIST_CAPS: Caps = {
  category: true,
  region: true,
  payment: true,
  delivery: true,
  review: true,
  customer: true,
  brazil: true,
};

export function olistView(ds: Dataset, f: DashFilters): DashView {
  const cf: CubeFilters = {
    from: f.from,
    to: f.to,
    state: f.region,
    category: f.category,
    bucket: f.bucket,
    payment: f.payment,
  };
  return {
    totals: total(ds, cf),
    months: monthly(ds, cf),
    category: breakdown(ds, cf, "category"),
    region: breakdown(ds, cf, "state"),
    payment: breakdown(ds, cf, "payment"),
    bucket: breakdown(ds, cf, "bucket"),
  };
}

// ---------- User file (DuckDB) ----------

interface Row {
  orders: number;
  revenue: number | null;
  late: number;
  review_sum: number | null;
  review_n: number;
  low_review_n: number;
  [k: string]: unknown;
}

const toTotals = (r?: Row): Totals => ({
  orders: r?.orders ?? 0,
  revenue: r?.revenue ?? 0,
  late: r?.late ?? 0,
  reviewSum: r?.review_sum ?? 0,
  reviewN: r?.review_n ?? 0,
  lowReviewN: r?.low_review_n ?? 0,
});

function monthRange(first: string, last: string): string[] {
  const out: string[] = [];
  let [y, m] = first.split("-").map(Number);
  const [ly, lm] = last.split("-").map(Number);
  while (y < ly || (y === ly && m <= lm)) {
    out.push(`${y}-${String(m).padStart(2, "0")}`);
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
    if (out.length > 600) break; // 50 years is enough for a dashboard
  }
  return out;
}

export async function fileDimsAndCaps(): Promise<{ dims: DashDims; caps: Caps }> {
  const [info] = await queryObjects<{
    first: string;
    last: string;
    n_cat: number;
    n_reg: number;
    n_pay: number;
    n_del: number;
    n_rev: number;
    n_cus: number;
  }>(`SELECT
    STRFTIME(MIN(order_date), '%Y-%m') AS first,
    STRFTIME(MAX(order_date), '%Y-%m') AS last,
    COUNT(category)::INTEGER AS n_cat,
    COUNT(region)::INTEGER AS n_reg,
    COUNT(payment)::INTEGER AS n_pay,
    COUNT(CASE WHEN delivered_date IS NOT NULL AND promised_date IS NOT NULL THEN 1 END)::INTEGER AS n_del,
    COUNT(review_score)::INTEGER AS n_rev,
    COUNT(customer_id)::INTEGER AS n_cus
  FROM orders`);
  const distinct = async (col: string) =>
    (await queryObjects<{ v: string }>(`SELECT DISTINCT ${col} AS v FROM orders WHERE ${col} IS NOT NULL ORDER BY 1`)).map(
      (r) => r.v,
    );
  const [category, region, payment] = await Promise.all([distinct("category"), distinct("region"), distinct("payment")]);
  return {
    dims: { month: monthRange(info.first, info.last), category, region, payment, bucket: BUCKETS },
    caps: {
      category: info.n_cat > 0,
      region: info.n_reg > 0,
      payment: info.n_pay > 0,
      delivery: info.n_del > 0,
      review: info.n_rev > 0,
      customer: info.n_cus > 0,
      brazil: region.length > 0 && region.every((r) => BRAZIL_STATES.has(r)),
    },
  };
}

async function byDim(sf: SqlFilters, dim: PanelDim, labels: string[], enabled: boolean): Promise<Totals[]> {
  if (!enabled) return labels.map(() => toTotals());
  const rows = await queryObjects<Row>(sqlBreakdown(sf, dim));
  const key = dim === "bucket" ? "delivery_timing" : dim;
  const map = new Map(rows.map((r) => [String(r[key]), r]));
  return labels.map((l) => toTotals(map.get(l)));
}

export async function fileView(dims: DashDims, caps: Caps, f: DashFilters): Promise<DashView> {
  const sf = toSqlFilters(dims, f);
  const [tot] = await queryObjects<Row>(sqlTotals(sf));
  const monthRows = await queryObjects<Row>(sqlMonthly(sf));
  const mmap = new Map(monthRows.map((r) => [String(r.month), r]));
  return {
    totals: toTotals(tot),
    months: dims.month.slice(f.from, f.to + 1).map((m) => toTotals(mmap.get(m))),
    category: await byDim(sf, "category", dims.category, caps.category),
    region: await byDim(sf, "region", dims.region, caps.region),
    payment: await byDim(sf, "payment", dims.payment, caps.payment),
    bucket: await byDim(sf, "bucket", dims.bucket, caps.delivery),
  };
}
