import { scaleBand, scaleLinear, scalePoint } from "d3-scale";
import { line } from "d3-shape";
import type { QueryResult } from "../engine/duck";

export type ChartKind = "bar" | "line";

/** Pick a chart for a result: a label column plus a number column. */
export function suggestChart(res: QueryResult): { kind: ChartKind; x: number; y: number } | null {
  if (res.rows.length < 2 || res.columns.length < 2) return null;
  const x = res.columns.findIndex((c) => c.kind !== "number");
  const numeric = res.columns.map((c, i) => ({ c, i })).filter(({ c, i }) => c.kind === "number" && i !== x);
  // Prefer a money column, since that is usually what the query is about.
  const money = numeric.find(({ c }) => /revenue|amount|sales|total|value/i.test(c.name));
  const y = (money ?? numeric[0])?.i ?? -1;
  if (x < 0 || y < 0) return null;
  const xCol = res.columns[x];
  const looksLikeTime =
    xCol.kind === "date" || res.rows.every((r) => typeof r[x] === "string" && /^\d{4}-\d{2}(-\d{2})?$/.test(r[x] as string));
  return { kind: looksLikeTime ? "line" : "bar", x, y };
}

interface Props {
  res: QueryResult;
  kind: ChartKind;
  x: number;
  y: number;
}

const fmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

export default function ResultChart({ res, kind, x, y }: Props) {
  const width = 720;
  const data = res.rows
    .map((r) => ({ label: String(r[x] ?? "(blank)"), v: typeof r[y] === "number" ? (r[y] as number) : NaN }))
    .filter((d) => Number.isFinite(d.v));
  const yName = res.columns[y].name;

  if (kind === "bar") {
    const top = data.slice(0, 25);
    const rowH = 26;
    const labelW = 180;
    const h = top.length * rowH + 8;
    const max = Math.max(...top.map((d) => d.v), 0);
    const min = Math.min(...top.map((d) => d.v), 0);
    const sx = scaleLinear().domain([min, max || 1]).range([0, width - labelW - 90]);
    const sy = scaleBand<number>().domain(top.map((_, i) => i)).range([0, h]).padding(0.2);
    return (
      <figure className="result-chart">
        <svg viewBox={`0 0 ${width} ${h}`} role="img" aria-label={`${yName} by ${res.columns[x].name}`}>
          {top.map((d, i) => (
            <g key={i} transform={`translate(0,${sy(i)})`}>
              <text x={labelW - 8} y={sy.bandwidth() / 2} dy="0.32em" textAnchor="end" className="rc-label">
                {d.label.length > 26 ? `${d.label.slice(0, 25)}…` : d.label}
              </text>
              <rect
                x={labelW + Math.min(sx(0), sx(d.v))}
                width={Math.max(Math.abs(sx(d.v) - sx(0)), 1)}
                height={sy.bandwidth()}
                rx={3}
                className="rc-bar"
              />
              <text x={labelW + Math.max(sx(d.v), sx(0)) + 6} y={sy.bandwidth() / 2} dy="0.32em" className="rc-value">
                {fmt.format(d.v)}
              </text>
            </g>
          ))}
        </svg>
        {data.length > 25 && <figcaption>First 25 of {data.length} rows</figcaption>}
      </figure>
    );
  }

  const h = 260;
  const m = { t: 12, r: 16, b: 28, l: 56 };
  const sx = scalePoint<string>().domain(data.map((d) => d.label)).range([m.l, width - m.r]);
  const vals = data.map((d) => d.v);
  const sy = scaleLinear()
    .domain([Math.min(0, ...vals), Math.max(...vals, 0) * 1.05 || 1])
    .nice(4)
    .range([h - m.b, m.t]);
  const path = line<{ label: string; v: number }>()
    .x((d) => sx(d.label) ?? 0)
    .y((d) => sy(d.v))(data);
  const every = Math.max(1, Math.ceil(data.length / 8));
  return (
    <figure className="result-chart">
      <svg viewBox={`0 0 ${width} ${h}`} role="img" aria-label={`${yName} over ${res.columns[x].name}`}>
        {sy.ticks(4).map((t) => (
          <g key={t}>
            <line x1={m.l} x2={width - m.r} y1={sy(t)} y2={sy(t)} className="grid" />
            <text x={m.l - 8} y={sy(t)} dy="0.32em" textAnchor="end" className="axis">
              {compact.format(t)}
            </text>
          </g>
        ))}
        {data.map((d, i) =>
          i % every === 0 ? (
            <text key={d.label} x={sx(d.label)} y={h - 8} textAnchor="middle" className="axis">
              {d.label}
            </text>
          ) : null,
        )}
        {path && <path d={path} className="trend-line" />}
        {data.length <= 40 &&
          data.map((d) => <circle key={d.label} cx={sx(d.label)} cy={sy(d.v)} r={3} className="trend-dot" />)}
      </svg>
      <figcaption>{yName}</figcaption>
    </figure>
  );
}
