import type { ReactNode } from "react";
import { scaleLinear } from "d3-scale";
import type { Metric, Totals } from "../data";

// Each state as one tile, placed roughly where it sits on the map of Brazil.
// [column, row]
const TILES: Record<string, [number, number]> = {
  RR: [2, 0], AP: [4, 0],
  AM: [1, 1], PA: [3, 1], MA: [5, 1], CE: [6, 1], RN: [7, 1],
  AC: [0, 2], RO: [1, 2], TO: [3, 2], PI: [5, 2], PE: [6, 2], PB: [7, 2],
  MT: [2, 3], GO: [3, 3], DF: [4, 3], BA: [5, 3], SE: [6, 3], AL: [7, 3],
  MS: [2, 4], SP: [3, 4], MG: [4, 4], ES: [5, 4],
  PR: [3, 5], RJ: [4, 5],
  SC: [3, 6],
  RS: [3, 7],
};

const STATE_NAMES: Record<string, string> = {
  AC: "Acre", AL: "Alagoas", AP: "Amapá", AM: "Amazonas", BA: "Bahia", CE: "Ceará",
  DF: "Distrito Federal", ES: "Espírito Santo", GO: "Goiás", MA: "Maranhão", MT: "Mato Grosso",
  MS: "Mato Grosso do Sul", MG: "Minas Gerais", PA: "Pará", PB: "Paraíba", PR: "Paraná",
  PE: "Pernambuco", PI: "Piauí", RJ: "Rio de Janeiro", RN: "Rio Grande do Norte",
  RS: "Rio Grande do Sul", RO: "Rondônia", RR: "Roraima", SC: "Santa Catarina", SP: "São Paulo",
  SE: "Sergipe", TO: "Tocantins",
};

const LOW = "#E6EAFA";
const HIGH = "#1C34A8";

interface Props {
  states: string[];
  totals: Totals[];
  metric: Metric;
  selected: number | null;
  onSelect: (index: number | null) => void;
  footer?: ReactNode;
}

export default function StateTileMap({ states, totals, metric, selected, onSelect, footer }: Props) {
  const values = states.map((_, i) =>
    totals[i].orders >= Math.max(metric.minOrders, 1) ? metric.value(totals[i]) : null,
  );
  const present = values.filter((v): v is number => v !== null);
  const min = Math.min(...present);
  const max = Math.max(...present);
  // Revenue and orders are very skewed (SP is about a third), so use a square-root scale for them.
  const t = (v: number) => {
    if (max === min) return 1;
    const lin = (v - min) / (max - min);
    return metric.isRate ? lin : Math.sqrt(lin);
  };
  const color = scaleLinear<string>().domain([0, 1]).range([LOW, HIGH]);

  return (
    <section className="panel">
      <header className="panel-head">
        <h2>Customer state</h2>
        <span className="panel-unit">{metric.label}</span>
      </header>
      <div className="tilemap" role="group" aria-label="States of Brazil">
        {states.map((code, i) => {
          const pos = TILES[code];
          if (!pos) return null;
          const v = values[i];
          const share = v === null ? null : t(v);
          const isSel = selected === i;
          const label = `${STATE_NAMES[code] ?? code}: ${
            v === null ? "too few orders" : metric.format(v)
          }, ${totals[i].orders.toLocaleString("en-US")} orders`;
          return (
            <button
              key={code}
              type="button"
              className={`tile${isSel ? " is-selected" : ""}${v === null ? " is-empty" : ""}`}
              style={{
                gridColumn: pos[0] + 1,
                gridRow: pos[1] + 1,
                background: share === null ? undefined : color(share),
                color: share !== null && share > 0.5 ? "#fff" : undefined,
              }}
              aria-pressed={isSel}
              aria-label={label}
              title={label}
              onClick={() => onSelect(isSel ? null : i)}
            >
              <span className="tile-code">{code}</span>
              <span className="tile-value">{v === null ? "–" : metric.short(v)}</span>
            </button>
          );
        })}
      </div>
      <div className="legend" aria-hidden="true">
        <span>{present.length ? metric.short(min) : ""}</span>
        <span className="legend-ramp" style={{ background: `linear-gradient(90deg, ${LOW}, ${HIGH})` }} />
        <span>{present.length ? metric.short(max) : ""}</span>
      </div>
      {footer}
    </section>
  );
}
