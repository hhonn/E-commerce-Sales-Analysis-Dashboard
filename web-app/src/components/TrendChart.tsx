import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { scaleLinear, scalePoint } from "d3-scale";
import { area, curveMonotoneX, line } from "d3-shape";
import type { Metric, Totals } from "../data";

interface Props {
  months: string[];
  values: Totals[];
  metric: Metric;
  footer?: ReactNode;
}

const HEIGHT = 300;
const M = { top: 16, right: 16, bottom: 32, left: 60 };

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export function monthLabel(ym: string, long = false): string {
  const [y, m] = ym.split("-").map(Number);
  return long ? `${MONTH_NAMES[m - 1]} ${y}` : `${MONTH_NAMES[m - 1]} ’${String(y).slice(2)}`;
}

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(800);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

export default function TrendChart({ months, values, metric, footer }: Props) {
  const [wrapRef, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);

  const points = useMemo(
    () => values.map((t, i) => ({ month: months[i], v: metric.value(t) })),
    [values, months, metric],
  );

  const innerW = Math.max(width - M.left - M.right, 100);
  const innerH = HEIGHT - M.top - M.bottom;

  const x = scalePoint<string>().domain(months).range([0, innerW]).padding(0.02);
  const vals = points.map((p) => p.v).filter((v): v is number => v !== null);
  const maxV = Math.max(...vals, 0);
  const minDomain = metric.key === "review" ? Math.max(0, Math.floor(Math.min(...vals, 5)) - 0.5) : 0;
  const y = scaleLinear()
    .domain([minDomain, maxV * 1.08 || 1])
    .nice(4)
    .range([innerH, 0]);

  const defined = (p: { v: number | null }) => p.v !== null;
  const linePath = line<{ month: string; v: number | null }>()
    .defined(defined)
    .x((p) => x(p.month) ?? 0)
    .y((p) => y(p.v ?? 0))
    .curve(curveMonotoneX)(points);
  const areaPath = area<{ month: string; v: number | null }>()
    .defined(defined)
    .x((p) => x(p.month) ?? 0)
    .y0(innerH)
    .y1((p) => y(p.v ?? 0))
    .curve(curveMonotoneX)(points);

  const every = innerW < 420 ? 6 : innerW < 700 ? 3 : 2;
  const ticks = y.ticks(4);

  function onMove(e: React.PointerEvent<SVGRectElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const step = innerW / Math.max(months.length - 1, 1);
    setHover(Math.max(0, Math.min(months.length - 1, Math.round(px / step))));
  }

  function onKey(e: React.KeyboardEvent<SVGSVGElement>) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const cur = hover ?? (e.key === "ArrowLeft" ? months.length : -1);
    const next = cur + (e.key === "ArrowRight" ? 1 : -1);
    setHover(Math.max(0, Math.min(months.length - 1, next)));
  }

  const h = hover !== null ? points[hover] : null;
  const hx = h ? x(h.month) ?? 0 : 0;

  return (
    <div className="trend" ref={wrapRef}>
      <svg
        width={width}
        height={HEIGHT}
        role="img"
        aria-label={`${metric.label} by month. Use the left and right arrow keys to read each month.`}
        tabIndex={0}
        onKeyDown={onKey}
        onBlur={() => setHover(null)}
      >
        <g transform={`translate(${M.left},${M.top})`}>
          {ticks.map((t) => (
            <g key={t} transform={`translate(0,${y(t)})`}>
              <line x2={innerW} className="grid" />
              <text x={-10} dy="0.32em" className="axis" textAnchor="end">
                {metric.short(t)}
              </text>
            </g>
          ))}
          {months.map((m, i) =>
            i % every === 0 ? (
              <text key={m} x={x(m)} y={innerH + 22} className="axis" textAnchor="middle">
                {monthLabel(m)}
              </text>
            ) : null,
          )}
          {areaPath && <path d={areaPath} className="trend-area" />}
          {linePath && <path d={linePath} className="trend-line" />}
          {h && h.v !== null && (
            <g>
              <line x1={hx} x2={hx} y1={0} y2={innerH} className="crosshair" />
              <circle cx={hx} cy={y(h.v)} r={5} className="trend-dot" />
            </g>
          )}
          <rect
            width={innerW}
            height={innerH}
            fill="transparent"
            onPointerMove={onMove}
            onPointerLeave={() => setHover(null)}
          />
        </g>
      </svg>
      {h && (
        <div
          className="tooltip"
          style={{ left: Math.min(Math.max(M.left + hx, 70), width - 70), top: M.top }}
          aria-live="polite"
        >
          <span className="tooltip-month">{monthLabel(h.month, true)}</span>
          <span className="tooltip-value">{h.v === null ? "No orders" : metric.format(h.v)}</span>
          <span className="tooltip-sub">{values[hover!].orders.toLocaleString("en-US")} orders</span>
        </div>
      )}
      <details className="data-table">
        <summary>Show the numbers</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">Month</th>
              <th scope="col">{metric.label}</th>
              <th scope="col">Orders</th>
            </tr>
          </thead>
          <tbody>
            {points.map((p, i) => (
              <tr key={p.month}>
                <td>{monthLabel(p.month, true)}</td>
                <td>{p.v === null ? "–" : metric.format(p.v)}</td>
                <td>{values[i].orders.toLocaleString("en-US")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
      {footer}
    </div>
  );
}
