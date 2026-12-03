// DuckDB running in the browser. Loaded only when the SQL editor or a user file needs it,
// so the first view of the Olist dashboard stays fast.

import type { AsyncDuckDB, AsyncDuckDBConnection } from "@duckdb/duckdb-wasm";

export interface QueryResult {
  columns: { name: string; kind: "number" | "date" | "text" }[];
  rows: unknown[][];
  /** Total rows returned by DuckDB, before any display limit. */
  rowCount: number;
  ms: number;
}

let ready: Promise<{ db: AsyncDuckDB; conn: AsyncDuckDBConnection }> | null = null;

type DuckModule = typeof import("@duckdb/duckdb-wasm");

/** VITE_SMALL_FILES=1 builds for hosts with a 32 MB per-file limit: only the smaller "eh" engine
 * (supported by every current browser) is shipped, copied next to the page as duckdb/duckdb-eh.wasm. */
async function pickBundle(duckdb: DuckModule) {
  if (import.meta.env.VITE_SMALL_FILES === "1") {
    const worker = await import("@duckdb/duckdb-wasm/dist/duckdb-browser-eh.worker.js?url");
    return {
      mainModule: new URL(`${import.meta.env.BASE_URL}duckdb/duckdb-eh.wasm`, window.location.href).href,
      mainWorker: new URL(worker.default, window.location.href).href,
      pthreadWorker: null,
    };
  }
  const [mvpWasm, mvpWorker, ehWasm, ehWorker] = await Promise.all([
    import("@duckdb/duckdb-wasm/dist/duckdb-mvp.wasm?url"),
    import("@duckdb/duckdb-wasm/dist/duckdb-browser-mvp.worker.js?url"),
    import("@duckdb/duckdb-wasm/dist/duckdb-eh.wasm?url"),
    import("@duckdb/duckdb-wasm/dist/duckdb-browser-eh.worker.js?url"),
  ]);
  return duckdb.selectBundle({
    mvp: { mainModule: mvpWasm.default, mainWorker: mvpWorker.default },
    eh: { mainModule: ehWasm.default, mainWorker: ehWorker.default },
  });
}

export function isLoaded() {
  return ready !== null;
}

async function start(
  duckdb: DuckModule,
  bundle: { mainModule: string; mainWorker: string | null; pthreadWorker?: string | null },
  crossOrigin: boolean,
) {
  // A worker script from another host (the CDN) has to be started through a same-origin blob.
  const workerUrl = crossOrigin
    ? URL.createObjectURL(new Blob([`importScripts("${bundle.mainWorker}");`], { type: "text/javascript" }))
    : bundle.mainWorker!;
  const worker = new Worker(workerUrl);
  const failed = new Promise<never>((_, reject) => {
    worker.addEventListener("error", () => reject(new Error("The SQL engine worker could not start")));
    setTimeout(() => reject(new Error("The SQL engine took too long to load")), 30_000);
  });
  try {
    const db = new duckdb.AsyncDuckDB(new duckdb.VoidLogger(), worker);
    await Promise.race([db.instantiate(bundle.mainModule, bundle.pthreadWorker ?? null), failed]);
    const conn = await db.connect();
    return { db, conn };
  } catch (e) {
    worker.terminate();
    throw e;
  } finally {
    if (crossOrigin) URL.revokeObjectURL(workerUrl);
  }
}

export function getDuck() {
  if (!ready) {
    ready = (async () => {
      const duckdb = await import("@duckdb/duckdb-wasm");
      // VITE_DUCKDB_CDN=1: load the engine from jsDelivr, so the host only serves small files.
      // If the CDN cannot be reached, fall back to the copy shipped with the site.
      if (import.meta.env.VITE_DUCKDB_CDN === "1" && import.meta.env.VITE_SMALL_FILES !== "1") {
        try {
          const cdn = await duckdb.selectBundle(duckdb.getJsDelivrBundles());
          return await start(duckdb, cdn, true);
        } catch {
          // fall through to the local copy
        }
      }
      return start(duckdb, await pickBundle(duckdb), false);
    })();
    ready.catch(() => {
      ready = null;
    });
  }
  return ready;
}

export async function registerFile(name: string, bytes: Uint8Array) {
  const { db } = await getDuck();
  await db.registerFileBuffer(name, bytes);
}

export async function exec(sql: string) {
  const { conn } = await getDuck();
  await conn.query(sql);
}

function toPlain(v: unknown, kind: QueryResult["columns"][number]["kind"]): unknown {
  if (v === null || v === undefined) return null;
  if (typeof v === "bigint") {
    const n = Number(v);
    return kind === "date" ? new Date(n).toISOString().slice(0, 10) : n;
  }
  if (kind === "date" && typeof v === "number") return new Date(v).toISOString().slice(0, 10);
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === "object" && v !== null && "toString" in v) return String(v);
  return v;
}

/** Run a query and return plain JS values. Numbers that DuckDB returns as BIGINT become numbers. */
export async function query(sql: string, limit = Infinity): Promise<QueryResult> {
  const { conn } = await getDuck();
  const t0 = performance.now();
  // Typed loosely: the Arrow types differ between DuckDB-WASM releases.
  const table = (await conn.query(sql)) as unknown as {
    schema: { fields: { name: string; type: unknown }[] };
    numRows: number;
    getChildAt: (i: number) => { get: (r: number) => unknown } | null;
  };
  const ms = performance.now() - t0;
  const columns: QueryResult["columns"] = table.schema.fields.map((f) => {
    const t = String(f.type).toLowerCase();
    const kind: "number" | "date" | "text" =
      t.startsWith("date") || t.startsWith("timestamp")
        ? "date"
        : /^(int|uint|float|decimal|double)/.test(t)
          ? "number"
          : "text";
    return { name: f.name, kind };
  });
  const n = Math.min(table.numRows, limit);
  const rows: unknown[][] = [];
  const vectors = columns.map((_, i) => table.getChildAt(i));
  for (let r = 0; r < n; r++) {
    rows.push(columns.map((c, i) => toPlain(vectors[i]?.get(r), c.kind)));
  }
  return { columns, rows, rowCount: table.numRows, ms };
}

/** Rows as objects, for queries the app itself writes. */
export async function queryObjects<T = Record<string, unknown>>(sql: string): Promise<T[]> {
  const res = await query(sql);
  return res.rows.map((r) => Object.fromEntries(res.columns.map((c, i) => [c.name, r[i]])) as T);
}

const OLIST_TABLE_READY = { done: false };

/** Load the Olist orders table (same columns as a mapped user file). */
export async function ensureOlistTable() {
  if (OLIST_TABLE_READY.done) return;
  const file = import.meta.env.VITE_SMALL_FILES === "1" ? "olist_orders.csv" : "olist_orders.csv.gz";
  const res = await fetch(`${import.meta.env.BASE_URL}data/${file}`);
  if (!res.ok) throw new Error(`Could not load ${file} (${res.status})`);
  const bytes = new Uint8Array(await res.arrayBuffer());
  // Some servers send .gz files with Content-Encoding: gzip, and the browser has then already unzipped them.
  const gz = bytes[0] === 0x1f && bytes[1] === 0x8b;
  const name = gz ? "olist_orders.csv.gz" : "olist_orders.csv";
  await registerFile(name, bytes);
  await exec(`CREATE OR REPLACE TABLE olist_orders AS
    SELECT * FROM read_csv('${name}', header = true, compression = '${gz ? "gzip" : "none"}',
      columns = {
        'order_id': 'VARCHAR', 'order_date': 'DATE', 'amount': 'DOUBLE', 'category': 'VARCHAR',
        'region': 'VARCHAR', 'customer_id': 'VARCHAR', 'payment': 'VARCHAR',
        'delivered_date': 'DATE', 'promised_date': 'DATE', 'review_score': 'DOUBLE'
      })`);
  OLIST_TABLE_READY.done = true;
}
