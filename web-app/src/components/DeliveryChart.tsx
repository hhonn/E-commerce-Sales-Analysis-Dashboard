import type { ReactNode } from "react";
import type { Totals } from "../data";

interface Props {
  buckets: string[];
  totals: Totals[];
  selected: number | null;
  onSelect: (index: number | null) => void;
  footer?: ReactNode;
}

// Average review score by how the delivery compared with the date promised at checkout.
export default function DeliveryChart({ buckets, totals, selected, onSelect, footer }: Props) {
  const allOrders = totals.reduce((s, t) => s + t.orders, 0) || 1;
  const lateIdx = buckets.map((b, i) => (b.includes("late") ? i : -1)).filter((i) => i >= 0);
  const late = lateIdx.reduce((s, i) => s + totals[i].orders, 0);

  return (
    <section className="panel">
      <header className="panel-head">
        <h2>Delivery date vs. review</h2>
        <span className="panel-unit">Average review</span>
      </header>
      <p className="panel-note">
        {((100 * late) / allOrders).toFixed(1)}% of these orders arrived after the promised date, and
        those customers rated far lower.
      </p>
      <div className="dbars">
        {buckets.map((b, i) => {
          const t = totals[i];
          const avg = t.reviewN ? t.reviewSum / t.reviewN : null;
          const isLate = b.includes("late");
          const isSel = selected === i;
          const low = t.reviewN ? (100 * t.lowReviewN) / t.reviewN : 0;
          return (
            <button
              key={b}
              type="button"
              className={`dbar${isLate ? " is-late" : ""}${isSel ? " is-selected" : ""}`}
              aria-pressed={isSel}
              aria-label={`${b}: average review ${avg?.toFixed(2) ?? "none"}, ${low.toFixed(0)}% gave 1 or 2 stars, ${t.orders.toLocaleString("en-US")} orders`}
              onClick={() => onSelect(isSel ? null : i)}
            >
              <span className="dbar-value">{avg === null ? "–" : avg.toFixed(2)}</span>
              <span className="dbar-track">
                <span className="dbar-fill" style={{ height: `${avg === null ? 0 : (avg / 5) * 100}%` }} />
              </span>
              <span className="dbar-label">{b}</span>
              <span className="dbar-sub">
                {((100 * t.orders) / allOrders).toFixed(1)}% of orders
                <br />
                {low.toFixed(0)}% gave 1–2 stars
              </span>
            </button>
          );
        })}
      </div>
      {footer}
    </section>
  );
}
