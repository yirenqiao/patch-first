import type { PointerEvent } from "react";
import { compact, int, nearest } from "../format";
import { type Order, results } from "../results";
import { useWidth } from "../useWidth";
import { Figure } from "./Figure";

const LINES: { key: Order; name: string; short: string }[] = [
  { key: "epss", name: "By likelihood (EPSS)", short: "Likelihood" },
  { key: "cvss", name: "By severity (CVSS)", short: "Severity" },
  { key: "random", name: "In any order", short: "Any order" },
];
const HEIGHT = 340, TOP = 12, BOTTOM = 44, LEFT = 40, Y_MAX = 50;

export function EffortChart({ index, onSelect }: { index: number; onSelect: (index: number) => void }) {
  const [box, width] = useWidth<HTMLDivElement>();
  const { points, orders, attacked, open } = results;
  const right = width < 520 ? 74 : 92, last = points.length - 1, xMax = points[last] ?? 1, at = points[index] ?? 0;
  const x = (n: number) => LEFT + (n / xMax) * (width - LEFT - right), y = (v: number) => HEIGHT - BOTTOM - (v / Y_MAX) * (HEIGHT - TOP - BOTTOM);
  const path = (key: Order) => orders[key].map((v, i) => `${i ? "L" : "M"}${x(points[i] ?? 0).toFixed(1)} ${y(v).toFixed(1)}`).join("");
  const follow = (e: PointerEvent<SVGSVGElement>) => onSelect(nearest(points, ((e.clientX - e.currentTarget.getBoundingClientRect().left - LEFT) / (width - LEFT - right)) * xMax));

  return (
    <Figure
      title="The same work, three orders"
      note={`How many of the ${attacked} vulnerabilities that were attacked later would have been fixed`}
      head={["Fixed", ...LINES.map((l) => l.name)]}
      rows={points.filter((p) => p % 5000 === 0).map((p) => [int(p), ...LINES.map((l) => (orders[l.key][points.indexOf(p)] ?? 0).toFixed(1))])}
    >
      <label className="budget" htmlFor="budget">
        <span>You can fix <output>{int(at)}</output> of {int(open)} open vulnerabilities</span>
        <input id="budget" type="range" min={0} max={xMax} step={250} value={at} aria-valuetext={`${int(at)} vulnerabilities`} onChange={(e) => onSelect(nearest(points, Number(e.target.value)))} />
      </label>
      <dl className="caught">
        {LINES.map((l) => (
          <div key={l.key}><dt><i className={`key ${l.key}`} />{l.name}</dt><dd><b>{Math.round(orders[l.key][index] ?? 0)}</b> of {attacked} fixed in time</dd></div>
        ))}
      </dl>
      <div ref={box}>
        <svg width={width} height={HEIGHT} role="img" aria-label="Line chart. The numbers are in the table below." onPointerMove={follow} onPointerDown={follow}>
          {[0, 10, 20, 30, 40, 50].map((v) => <g key={v}><line className={v ? "grid" : "axis"} x1={LEFT} x2={width - right} y1={y(v)} y2={y(v)} /><text className="tick" x={LEFT - 8} y={y(v) + 4} textAnchor="end">{v}</text></g>)}
          {[0, 10000, 20000, 30000, 40000].map((v) => <text key={v} className="tick" x={x(v)} y={HEIGHT - BOTTOM + 20} textAnchor="middle">{compact(v)}</text>)}
          <text className="tick" x={(LEFT + width - right) / 2} y={HEIGHT - 6} textAnchor="middle">Vulnerabilities fixed</text>
          <line className="cross" x1={x(at)} x2={x(at)} y1={TOP} y2={HEIGHT - BOTTOM} />
          {[...LINES].reverse().map((l) => (
            <g key={l.key}>
              <path className={`line ${l.key}`} d={path(l.key)} />
              <circle className={`dot ${l.key}`} cx={x(at)} cy={y(orders[l.key][index] ?? 0)} r={5} />
              <text className="end" x={x(xMax) + 8} y={y(orders[l.key][last] ?? 0) + 4}>{l.short}</text>
            </g>
          ))}
        </svg>
      </div>
    </Figure>
  );
}
