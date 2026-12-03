import { useState, type ReactNode } from "react";
import type { Metric, Totals } from "../data";

interface Props {
  title: string;
  note?: string;
  labels: string[];
  totals: Totals[];
  metric: Metric;
  selected: number | null;
  onSelect: (index: number | null) => void;
  initialRows?: number;
  formatLabel?: (s: string) => string;
  footer?: ReactNode;
}

export default function BarList({
  title,
  note,
  labels,
  totals,
  metric,
  selected,
  onSelect,
  initialRows = 8,
  formatLabel = (s) => s,
  footer,
}: Props) {
  const [expanded, setExpanded] = useState(false);

  const rows = labels
    .map((label, i) => ({ i, label, t: totals[i], v: metric.value(totals[i]) }))
    .filter((r) => r.t.orders > 0 && r.v !== null && r.t.orders >= metric.minOrders)
    .sort((a, b) => (b.v as number) - (a.v as number));

  if (rows.length === 0) {
    return (
      <section className="panel">
        <header className="panel-head">
          <h2>{title}</h2>
        </header>
        <p className="panel-note">No orders match the current filters.</p>
        {footer}
      </section>
    );
  }

  const hidden = labels.filter((_, i) => totals[i].orders > 0).length - rows.length;
  const max = Math.max(...rows.map((r) => r.v as number), 0) || 1;
  let shown = expanded ? rows : rows.slice(0, initialRows);
  const selRow = rows.find((r) => r.i === selected);
  if (selRow && !shown.includes(selRow)) shown = [...shown, selRow];

  return (
    <section className="panel">
      <header className="panel-head">
        <h2>{title}</h2>
        <span className="panel-unit">{metric.label}</span>
      </header>
      {note && <p className="panel-note">{note}</p>}
      <ul className="barlist">
        {shown.map((r) => {
          const isSel = r.i === selected;
          return (
            <li key={r.i}>
              <button
                type="button"
                className={`bar-row${isSel ? " is-selected" : ""}`}
                aria-pressed={isSel}
                onClick={() => onSelect(isSel ? null : r.i)}
              >
                <span className="bar-fill" style={{ width: `${(100 * (r.v as number)) / max}%` }} />
                <span className="bar-label">{formatLabel(r.label)}</span>
                <span className="bar-value">{metric.format(r.v as number)}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="panel-foot">
        {rows.length > initialRows && (
          <button type="button" className="link-button" onClick={() => setExpanded(!expanded)}>
            {expanded ? "Show fewer" : `Show all ${rows.length}`}
          </button>
        )}
        {metric.isRate && hidden > 0 && (
          <span className="panel-hint">
            {hidden} with fewer than {metric.minOrders} orders not ranked
          </span>
        )}
      </div>
      {footer}
    </section>
  );
}
