import { useEffect, useRef, useState } from "react";
import { query, queryObjects, type QueryResult } from "../engine/duck";
import { EXAMPLES } from "../engine/examples";
import { sizeBucket, track } from "../analytics";
import type { Caps } from "../source";
import ResultChart, { suggestChart, type ChartKind } from "./ResultChart";

interface Props {
  sql: string;
  onSqlChange: (sql: string) => void;
  caps: Caps;
  /** False while DuckDB and the data are still loading. */
  ready: boolean;
  sourceName: string;
  hasRaw: boolean;
  sourceKind: "olist" | "file";
}

interface TableInfo {
  name: string;
  columns: { name: string; type: string }[];
}

const SHOW_ROWS = 500;

function toCsv(res: QueryResult) {
  const cell = (v: unknown) => {
    if (v === null || v === undefined) return "";
    const s = String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [res.columns.map((c) => cell(c.name)).join(","), ...res.rows.map((r) => r.map(cell).join(","))].join("\n");
}

export default function SqlEditor({ sql, onSqlChange, caps, ready, sourceName, hasRaw, sourceKind }: Props) {
  const [result, setResult] = useState<QueryResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [view, setView] = useState<"table" | ChartKind>("table");
  const [yCol, setYCol] = useState<number | null>(null);
  const [tables, setTables] = useState<TableInfo[]>([]);
  const textRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!ready) return;
    const names = hasRaw ? ["orders", "raw"] : ["orders"];
    Promise.all(
      names.map(async (name) => ({
        name,
        columns: (await queryObjects<{ column_name: string; column_type: string }>(`DESCRIBE ${name}`)).map((c) => ({
          name: c.column_name,
          type: c.column_type.toLowerCase(),
        })),
      })),
    ).then(setTables, () => setTables([]));
  }, [ready, hasRaw, sourceName]);

  async function run() {
    if (!ready || running) return;
    setRunning(true);
    setError(null);
    const fromExample = EXAMPLES.some((e) => e.sql === sql);
    try {
      const res = await query(sql, 100_000);
      track("sql_run", { source: sourceKind, ok: true, ms: Math.round(res.ms), rows_bucket: sizeBucket(res.rowCount), from_example: fromExample });
      setResult(res);
      setYCol(null);
      const s = suggestChart(res);
      setView(s ? s.kind : "table");
    } catch (e) {
      track("sql_run", { source: sourceKind, ok: false, from_example: fromExample });
      setResult(null);
      setError((e as Error).message.replace(/^.*?Error: /, ""));
    } finally {
      setRunning(false);
    }
  }

  // Run once when the editor opens with a query (for example from "Open in SQL editor").
  const firstRun = useRef(false);
  useEffect(() => {
    if (ready && !firstRun.current) {
      firstRun.current = true;
      run();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  function insert(text: string) {
    const el = textRef.current;
    if (!el) return;
    const { selectionStart: a, selectionEnd: b } = el;
    const next = sql.slice(0, a) + text + sql.slice(b);
    onSqlChange(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(a + text.length, a + text.length);
    });
  }

  const chart = result ? suggestChart(result) : null;
  const examples = EXAMPLES.filter((e) => e.needs.every((n) => caps[n]));

  return (
    <section className="sql" aria-label="SQL editor">
      <div className="sql-layout">
        <aside className="sql-schema">
          <h2>Tables</h2>
          {!ready && <p className="panel-hint">Loading the SQL engine…</p>}
          {tables.map((t) => (
            <div key={t.name} className="schema-table">
              <button type="button" className="schema-name" onClick={() => insert(t.name)}>
                {t.name}
              </button>
              <p className="panel-hint">
                {t.name === "orders" ? `${sourceName}, standard columns` : "your file as it was read"}
              </p>
              <ul>
                {t.columns.map((c) => (
                  <li key={c.name}>
                    <button type="button" onClick={() => insert(/^[a-z_][a-z0-9_]*$/.test(c.name) ? c.name : `"${c.name}"`)}>
                      {c.name}
                    </button>
                    <span>{c.type}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <p className="panel-hint">Click a name to insert it. This is DuckDB SQL, close to PostgreSQL.</p>
        </aside>

        <div className="sql-main">
          <div className="sql-toolbar">
            <label className="examples">
              <span className="visually-hidden">Example queries</span>
              <select
                value=""
                onChange={(e) => {
                  const ex = examples[Number(e.target.value)];
                  if (ex) {
                    track("example_load", { title: ex.title, source: sourceKind });
                    onSqlChange(ex.sql);
                  }
                }}
              >
                <option value="">Load an example query…</option>
                {examples.map((ex, i) => (
                  <option key={ex.title} value={i}>
                    {ex.title}
                  </option>
                ))}
              </select>
            </label>
            <span className="panel-hint run-hint">Ctrl + Enter to run</span>
            <button type="button" className="button-primary" onClick={run} disabled={!ready || running}>
              {running ? "Running…" : "Run"}
            </button>
          </div>
          <textarea
            ref={textRef}
            className="sql-input"
            value={sql}
            spellCheck={false}
            wrap="off"
            aria-label="SQL query"
            onChange={(e) => onSqlChange(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                e.preventDefault();
                run();
              } else if (e.key === "Tab" && !e.shiftKey) {
                e.preventDefault();
                insert("  ");
              }
            }}
            rows={Math.min(Math.max(sql.split("\n").length + 1, 8), 26)}
          />

          {error && (
            <p className="notice is-error" role="alert">
              {error}
            </p>
          )}

          {result && (
            <div className="sql-result">
              <div className="result-bar">
                <span>
                  {result.rowCount.toLocaleString("en-US")} {result.rowCount === 1 ? "row" : "rows"} in{" "}
                  {result.ms < 1000 ? `${result.ms.toFixed(0)} ms` : `${(result.ms / 1000).toFixed(1)} s`}
                  {result.rowCount > result.rows.length && `, first ${result.rows.length.toLocaleString("en-US")} kept`}
                </span>
                <div className="segmented" role="group" aria-label="Show result as">
                  {(["table", "bar", "line"] as const).map((v) => (
                    <button
                      key={v}
                      type="button"
                      aria-pressed={view === v}
                      disabled={v !== "table" && !chart}
                      onClick={() => setView(v)}
                    >
                      {v === "table" ? "Table" : v === "bar" ? "Bar chart" : "Line chart"}
                    </button>
                  ))}
                </div>
                {view !== "table" && chart && (
                  <label className="ycol">
                    <span>Value</span>
                    <select value={yCol ?? chart.y} onChange={(e) => setYCol(Number(e.target.value))}>
                      {result.columns.map((c, i) =>
                        c.kind === "number" && i !== chart.x ? (
                          <option key={c.name} value={i}>
                            {c.name}
                          </option>
                        ) : null,
                      )}
                    </select>
                  </label>
                )}
                <button
                  type="button"
                  className="link-button"
                  onClick={() => {
                    const blob = new Blob([toCsv(result)], { type: "text/csv" });
                    const a = document.createElement("a");
                    a.href = URL.createObjectURL(blob);
                    a.download = "query_result.csv";
                    a.click();
                    URL.revokeObjectURL(a.href);
                  }}
                >
                  Download CSV
                </button>
              </div>
              {view !== "table" && chart ? (
                <ResultChart res={result} kind={view} x={chart.x} y={yCol ?? chart.y} />
              ) : (
                <div className="result-table-wrap">
                  <table className="result-table">
                    <thead>
                      <tr>
                        {result.columns.map((c) => (
                          <th key={c.name} scope="col" className={c.kind === "number" ? "num" : undefined}>
                            {c.name}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {result.rows.slice(0, SHOW_ROWS).map((r, i) => (
                        <tr key={i}>
                          {r.map((v, j) => (
                            <td key={j} className={result.columns[j].kind === "number" ? "num" : undefined}>
                              {v === null
                                ? ""
                                : typeof v === "number"
                                  ? v.toLocaleString("en-US", { maximumFractionDigits: 4 })
                                  : String(v)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {result.rows.length > SHOW_ROWS && (
                    <p className="panel-hint">Showing {SHOW_ROWS} rows. Download the CSV for all of them.</p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
