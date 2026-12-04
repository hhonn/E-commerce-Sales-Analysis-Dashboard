import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import BarList from "./components/BarList";
import DeliveryChart from "./components/DeliveryChart";
import FileLoader from "./components/FileLoader";
import SqlEditor from "./components/SqlEditor";
import SqlDrawer from "./components/SqlDrawer";
import SqlPeek from "./components/SqlPeek";
import StateTileMap from "./components/StateTileMap";
import TrendChart, { monthLabel } from "./components/TrendChart";
import { analyticsEnabled, sizeBucket, track } from "./analytics";
import { loadDataset, makeMetrics, metricByKey, type Dataset, type MetricKey } from "./data";
import { ensureOlistTable, getDuck } from "./engine/duck";
import { EXAMPLES } from "./engine/examples";
import { pointOrdersAtOlist, type BuildResult, type LoadedFile, type Mapping } from "./engine/mapping";
import { sqlBreakdown, sqlMonthly, sqlTotals } from "./engine/sqlgen";
import {
  OLIST_CAPS,
  fileDimsAndCaps,
  fileView,
  olistDims,
  olistView,
  toSqlFilters,
  type Caps,
  type DashDims,
  type DashFilters,
  type DashView,
} from "./source";

const REPO_URL = "https://github.com/hhonn/E-commerce-Sales-Analysis-Dashboard";

const PAYMENT_NAMES: Record<string, string> = {
  credit_card: "Credit card",
  boleto: "Boleto (bank slip)",
  voucher: "Voucher",
  debit_card: "Debit card",
  unknown: "Unknown",
};

const prettyCategory = (s: string) => {
  const t = s.replace(/_/g, " ");
  return t.charAt(0).toUpperCase() + t.slice(1);
};

type Source =
  | { kind: "olist" }
  | { kind: "file"; name: string; rows: number; dropped: number; notes: string[]; dims: DashDims; caps: Caps };

type Tab = "dashboard" | "sql" | "upload";

const emptyFilters = (dims: DashDims): DashFilters => ({
  from: 0,
  to: dims.month.length - 1,
  category: null,
  region: null,
  payment: null,
  bucket: null,
});

// Olist filters live in the URL so a filtered view can be shared.
function readUrl(dims: DashDims): { filters: DashFilters; metric: MetricKey } {
  const p = new URLSearchParams(window.location.search);
  const idx = (list: string[], key: string) => {
    const v = p.get(key);
    const i = v === null ? -1 : list.indexOf(v);
    return i >= 0 ? i : null;
  };
  const from = idx(dims.month, "from") ?? 0;
  const to = idx(dims.month, "to") ?? dims.month.length - 1;
  const metric = p.get("metric") as MetricKey | null;
  return {
    filters: {
      from: Math.min(from, to),
      to: Math.max(from, to),
      region: idx(dims.region, "state"),
      category: idx(dims.category, "category"),
      bucket: idx(dims.bucket, "delivery"),
      payment: idx(dims.payment, "payment"),
    },
    metric: metric && metric in metricByKey ? metric : "revenue",
  };
}

function writeUrl(dims: DashDims, f: DashFilters, metric: MetricKey) {
  const p = new URLSearchParams();
  if (metric !== "revenue") p.set("metric", metric);
  if (f.from !== 0) p.set("from", dims.month[f.from]);
  if (f.to !== dims.month.length - 1) p.set("to", dims.month[f.to]);
  if (f.region !== null) p.set("state", dims.region[f.region]);
  if (f.category !== null) p.set("category", dims.category[f.category]);
  if (f.bucket !== null) p.set("delivery", dims.bucket[f.bucket]);
  if (f.payment !== null) p.set("payment", dims.payment[f.payment]);
  const qs = p.toString();
  try {
    window.history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
  } catch {
    // Some embedded viewers do not allow changing the URL. The page works without it.
  }
}

export default function App() {
  const [cube, setCube] = useState<Dataset | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [source, setSource] = useState<Source>({ kind: "olist" });
  const [tab, setTab] = useState<Tab>("dashboard");
  const [filters, setFilters] = useState<DashFilters | null>(null);
  const [metricKey, setMetricKey] = useState<MetricKey>("revenue");
  const [fileViewState, setFileViewState] = useState<DashView | null>(null);
  const [sql, setSql] = useState(EXAMPLES[0].sql);
  const [sqlReady, setSqlReady] = useState(false);
  const [sqlError, setSqlError] = useState<string | null>(null);
  const [drawer, setDrawer] = useState<{ title: string; sql: string } | null>(null);
  const closeDrawer = useCallback(() => setDrawer(null), []);
  const request = useRef(0);

  useEffect(() => {
    loadDataset(`${import.meta.env.BASE_URL}data/olist.json`)
      .then((d) => {
        const init = readUrl(olistDims(d));
        track("page_view", { source: "olist", filtered: window.location.search.length > 1 });
        setCube(d);
        setFilters(init.filters);
        setMetricKey(init.metric);
      })
      .catch((e: Error) => setError(e.message));
  }, []);

  const dims: DashDims | null = source.kind === "file" ? source.dims : cube ? olistDims(cube) : null;
  const caps: Caps = source.kind === "file" ? source.caps : OLIST_CAPS;

  useEffect(() => {
    if (source.kind === "olist" && dims && filters) writeUrl(dims, filters, metricKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source.kind, filters, metricKey, cube]);

  // Olist: computed in JS. User file: computed by DuckDB.
  const olist = useMemo(
    () => (source.kind === "olist" && cube && filters ? olistView(cube, filters) : null),
    [source.kind, cube, filters],
  );
  useEffect(() => {
    if (source.kind !== "file" || !filters) return;
    const id = ++request.current;
    fileView(source.dims, source.caps, filters).then(
      (v) => id === request.current && setFileViewState(v),
      (e: Error) => id === request.current && setError(e.message),
    );
  }, [source, filters]);
  const view = source.kind === "olist" ? olist : fileViewState;

  // The SQL tab needs DuckDB, and for Olist the orders table loaded into it.
  useEffect(() => {
    if (tab !== "sql" || source.kind !== "olist") return;
    let cancelled = false;
    setSqlReady(false);
    setSqlError(null);
    (async () => {
      await getDuck();
      await ensureOlistTable();
      await pointOrdersAtOlist();
    })().then(
      () => !cancelled && setSqlReady(true),
      (e: Error) => !cancelled && setSqlError(e.message),
    );
    return () => {
      cancelled = true;
    };
  }, [tab, source.kind]);

  const metricSet = useMemo(() => makeMetrics(source.kind === "file" ? "" : "R$"), [source.kind]);
  const availableMetrics = metricSet.filter(
    (m) => (m.key !== "late" || caps.delivery) && (m.key !== "review" || caps.review),
  );
  const metric = availableMetrics.find((m) => m.key === metricKey) ?? availableMetrics[0];

  async function onFileReady(file: LoadedFile, build: BuildResult, mapping: Mapping) {
    track("dashboard_built", {
      fields: Object.entries(mapping)
        .filter(([, v]) => v)
        .map(([k]) => k),
      rows_bucket: sizeBucket(build.rows),
      dropped_pct: file.rows ? Math.round((100 * build.dropped) / file.rows) : 0,
    });
    const { dims: d, caps: c } = await fileDimsAndCaps();
    setFileViewState(null);
    setSource({ kind: "file", name: file.name, rows: build.rows, dropped: build.dropped, notes: build.notes, dims: d, caps: c });
    setFilters(emptyFilters(d));
    setMetricKey("revenue");
    setSqlReady(true);
    setTab("dashboard");
    try {
      window.history.replaceState(null, "", window.location.pathname);
    } catch {
      // see writeUrl
    }
  }

  function backToOlist() {
    if (!cube) return;
    setSource({ kind: "olist" });
    setFilters(emptyFilters(olistDims(cube)));
    setFileViewState(null);
    setSqlReady(false);
    setTab("dashboard");
  }

  function openInEditor(text: string) {
    setDrawer(null);
    setSql(text);
    setTab("sql");
  }

  if (error) {
    return (
      <main className="page">
        <p className="notice is-error">Something went wrong: {error}</p>
        {source.kind === "file" && (
          <button type="button" className="button-secondary" onClick={() => { setError(null); backToOlist(); }}>
            Back to Olist data
          </button>
        )}
      </main>
    );
  }
  if (!dims || !filters) {
    return (
      <main className="page">
        <p className="loading">Loading 96,203 orders…</p>
      </main>
    );
  }

  const set = (patch: Partial<DashFilters>) => {
    for (const [k, v] of Object.entries(patch)) {
      if (v !== null && ["region", "category", "payment", "bucket"].includes(k)) track("filter_set", { dim: k });
    }
    if ("from" in patch || "to" in patch) track("filter_set", { dim: "period" });
    setFilters({ ...filters, ...patch });
  };
  const openTab = (t: Tab) => {
    if (t !== tab) track("tab_open", { tab: t, source: source.kind });
    setTab(t);
  };
  const sf = toSqlFilters(dims, filters);
  const showSql = (title: string, q: string) => {
    track("sql_drawer_open", { panel: title.replace(/ by month$/, " by month"), source: source.kind });
    setDrawer({ title, sql: q });
  };
  const peek = (title: string, q: string, label?: string) => (
    <SqlPeek title={title} sql={q} onShow={showSql} label={label} />
  );
  const isFile = source.kind === "file";
  const sourceName = isFile ? source.name : "Olist orders";

  const formatPayment = (s: string) => (isFile ? s : PAYMENT_NAMES[s] ?? s);
  const formatCategory = (s: string) => (isFile ? s : prettyCategory(s));

  const active: { key: keyof DashFilters; label: string }[] = [];
  if (filters.region !== null)
    active.push({ key: "region", label: `${caps.brazil ? "State" : "Region"} ${dims.region[filters.region]}` });
  if (filters.category !== null) active.push({ key: "category", label: formatCategory(dims.category[filters.category]) });
  if (filters.bucket !== null) active.push({ key: "bucket", label: `Delivery ${dims.bucket[filters.bucket]}` });
  if (filters.payment !== null) active.push({ key: "payment", label: formatPayment(dims.payment[filters.payment]) });

  return (
    <main className="page">
      <header className="masthead">
        <div className="masthead-text">
          <p className="brand">
            <span className="brand-name">Talad</span>
            <span className="brand-tag">Sales dashboards you can read down to the SQL</span>
          </p>
          <h1>{isFile ? source.name : "Olist marketplace sales"}</h1>
          <p className="lede">
            {isFile ? (
              <>
                {source.rows.toLocaleString("en-US")} rows from your file
                {source.dropped > 0 && <>, {source.dropped.toLocaleString("en-US")} skipped because the date or amount could not be read</>}
                . Everything is computed in this browser tab.
              </>
            ) : (
              <>
                Sample data: delivered orders from Olist, an online marketplace in Brazil. Click a category, state, bar
                or payment method to filter the page, open the SQL behind any panel, or use your own sales file.
              </>
            )}
          </p>
        </div>
        <div className="source" aria-label="Data source">
          <span className="source-label">Data</span>
          <span className="source-name">{isFile ? source.name : "Olist, 96,203 orders"}</span>
          <div className="source-actions">
            {isFile ? (
              <>
                <button type="button" className="link-button" onClick={() => openTab("upload")}>
                  Load another file
                </button>
                <button type="button" className="link-button" onClick={backToOlist}>
                  Back to Olist
                </button>
              </>
            ) : (
              <button
                type="button"
                className={tab === "upload" ? "button-secondary is-on" : "button-secondary"}
                onClick={() => openTab("upload")}
              >
                Use your own file
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="toolbar">
        <div className="toolbar-row">
          <nav className="tabs" aria-label="Views">
            <button type="button" aria-current={tab === "dashboard" ? "page" : undefined} onClick={() => openTab("dashboard")}>
              Dashboard
            </button>
            <button type="button" aria-current={tab === "sql" ? "page" : undefined} onClick={() => openTab("sql")}>
              SQL
            </button>
          </nav>
          {tab === "dashboard" && (
            <div className="period" role="group" aria-label="Period">
              <span className="period-label">Period</span>
              <label>
                <span className="visually-hidden">From</span>
                <select value={filters.from} onChange={(e) => set({ from: Math.min(Number(e.target.value), filters.to) })}>
                  {dims.month.map((m, i) => (
                    <option key={m} value={i}>
                      {monthLabel(m, true)}
                    </option>
                  ))}
                </select>
              </label>
              <span className="period-to" aria-hidden="true">
                to
              </span>
              <label>
                <span className="visually-hidden">To</span>
                <select value={filters.to} onChange={(e) => set({ to: Math.max(Number(e.target.value), filters.from) })}>
                  {dims.month.map((m, i) => (
                    <option key={m} value={i}>
                      {monthLabel(m, true)}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
        </div>
        {tab === "dashboard" && active.length > 0 && (
          <div className="filters" aria-label="Active filters">
            <span className="filters-label">Showing only</span>
            {active.map((a) => (
              <button key={a.key} type="button" className="chip" onClick={() => set({ [a.key]: null })}>
                {a.label}
                <span aria-hidden="true" className="chip-x">
                  ×
                </span>
                <span className="visually-hidden">, remove filter</span>
              </button>
            ))}
            <button
              type="button"
              className="link-button"
              onClick={() => set({ region: null, category: null, bucket: null, payment: null })}
            >
              Clear all
            </button>
          </div>
        )}
      </div>

      {isFile && source.notes.length > 0 && tab === "dashboard" && (
        <p className="notice">{source.notes.join(" ")}</p>
      )}

      {tab === "upload" && <FileLoader onCancel={() => setTab("dashboard")} onReady={onFileReady} />}

      {tab === "sql" &&
        (sqlError ? (
          <p className="notice is-error">The SQL engine did not load: {sqlError}</p>
        ) : (
          <SqlEditor
            sql={sql}
            onSqlChange={setSql}
            caps={caps}
            ready={sqlReady}
            sourceName={sourceName}
            hasRaw={isFile}
            sourceKind={source.kind}
          />
        ))}

      {tab === "dashboard" && (
        <>
          {!view ? (
            <p className="loading">Running the queries…</p>
          ) : (
            <>
              <section className="headline">
                <div
                  className="metrics"
                  role="tablist"
                  aria-label="Metric shown in the chart and lists"
                  style={{ "--metric-count": availableMetrics.length } as React.CSSProperties}
                >
                  {availableMetrics.map((m) => {
                    const v = m.value(view.totals);
                    const isSel = m.key === metric.key;
                    return (
                      <button
                        key={m.key}
                        role="tab"
                        type="button"
                        aria-selected={isSel}
                        className={`metric${isSel ? " is-selected" : ""}`}
                        onClick={() => {
                          if (m.key !== metric.key) track("metric_select", { metric: m.key, source: source.kind });
                          setMetricKey(m.key);
                        }}
                      >
                        <span className="metric-label">{m.label}</span>
                        <span className="metric-value">{v === null ? "–" : m.format(v)}</span>
                      </button>
                    );
                  })}
                </div>
                <TrendChart
                  months={dims.month.slice(filters.from, filters.to + 1)}
                  values={view.months}
                  metric={metric}
                  footer={
                    <div className="trend-peeks">
                      {peek("The numbers at the top", sqlTotals(sf), "SQL for the totals")}
                      {peek(`${metric.label} by month`, sqlMonthly(sf), "SQL for the chart")}
                    </div>
                  }
                />
              </section>

              <div
                className={`panels${
                  caps.category && caps.region && caps.payment && caps.delivery && caps.review ? " panels-full" : ""
                }`}
              >
                {caps.category && (
                  <div className="cell cell-category">
                  <BarList
                    initialRows={caps.region && caps.payment ? 15 : 10}
                    title="Product category"
                    note={isFile ? undefined : "Each order counts under the category of its most expensive item."}
                    labels={dims.category}
                    totals={view.category}
                    metric={metric}
                    selected={filters.category}
                    onSelect={(i) => set({ category: i })}
                    formatLabel={formatCategory}
                    footer={peek("Product category", sqlBreakdown(sf, "category"))}
                  />
                  </div>
                )}
                {caps.region && (
                  <div className="cell cell-region">
                  {caps.brazil ? (
                    <StateTileMap
                      states={dims.region}
                      totals={view.region}
                      metric={metric}
                      selected={filters.region}
                      onSelect={(i) => set({ region: i })}
                      footer={peek(caps.brazil ? "Customer state" : "Region", sqlBreakdown(sf, "region"))}
                    />
                  ) : (
                    <BarList
                      title="Region"
                      labels={dims.region}
                      totals={view.region}
                      metric={metric}
                      selected={filters.region}
                      onSelect={(i) => set({ region: i })}
                      footer={peek(caps.brazil ? "Customer state" : "Region", sqlBreakdown(sf, "region"))}
                    />
                  )}
                  </div>
                )}
                {caps.delivery && caps.review && (
                  <div className="cell cell-delivery">
                  <DeliveryChart
                    buckets={dims.bucket}
                    totals={view.bucket}
                    selected={filters.bucket}
                    onSelect={(i) => set({ bucket: i })}
                    footer={peek("Delivery date vs. review", sqlBreakdown(sf, "bucket"))}
                  />
                  </div>
                )}
                {caps.payment && (
                  <div className="cell cell-payment">
                  <BarList
                    title="Payment method"
                    note={isFile ? undefined : "The method that paid for most of the order."}
                    labels={dims.payment}
                    totals={view.payment}
                    metric={metric}
                    selected={filters.payment}
                    onSelect={(i) => set({ payment: i })}
                    formatLabel={formatPayment}
                    footer={peek("Payment method", sqlBreakdown(sf, "payment"))}
                  />
                  </div>
                )}
              </div>
              {isFile && !caps.category && !caps.region && !caps.payment && (
                <p className="notice">
                  Map a category, region or payment column to see breakdowns here, or explore the data in the SQL tab.
                </p>
              )}
            </>
          )}
        </>
      )}

      {drawer && <SqlDrawer title={drawer.title} sql={drawer.sql} onClose={closeDrawer} onOpen={openInEditor} />}

      <footer className="colophon">
        <div>
          <h2>{isFile ? "Your file" : "About the sample data"}</h2>
          {isFile ? (
            <p>
              Your file was read in this browser tab with DuckDB-WASM. Nothing was uploaded, and reloading the page
              clears it.
            </p>
          ) : (
            <p>
              <a href="https://www.kaggle.com/datasets/olistbr/brazilian-ecommerce">Brazilian E-Commerce Public Dataset by Olist</a>{" "}
              (CC BY-NC-SA 4.0). Delivered orders placed from January 2017 to August 2018. Revenue is the sum of item
              prices in Brazilian reais, without freight.
            </p>
          )}
        </div>
        <div>
          <h2>About Talad</h2>
          <p>
            Talad runs DuckDB in your browser and is written in React and TypeScript. The Olist analysis behind the
            sample (SQL, notebook, Excel, Power BI) and the code are in the <a href={REPO_URL}>GitHub repository</a>.
            Built by Nattawut Chaturaponkul.
          </p>
          {analyticsEnabled && (
            <p className="colophon-privacy">
              The page counts which features are used (tabs, metrics, example queries, file type and size range) with
              a random id for each visit. It never sends file contents, column names, filter values or your SQL.
            </p>
          )}
        </div>
      </footer>
    </main>
  );
}
