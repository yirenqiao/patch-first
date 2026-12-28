import { type KeyboardEvent, type PointerEvent, useState } from "react";
import { compact, int, month } from "../format";
import { published, results } from "../results";
import { useWidth } from "../useWidth";
import { Figure } from "./Figure";

const HEIGHT = 240, TOP = 12, BOTTOM = 28, LEFT = 40, RIGHT = 12, Y_MAX = 20000;
const YEARS = [...new Set(results.growth.map((g) => g.month.slice(0, 4)))];

export function GrowthChart() {
  const [box, width] = useWidth<HTMLDivElement>();
  const data = results.growth, last = data.length - 1;
  const [index, setIndex] = useState(last - 1);
  const x = (i: number) => LEFT + (i / last) * (width - LEFT - RIGHT), y = (v: number) => HEIGHT - BOTTOM - (v / Y_MAX) * (HEIGHT - TOP - BOTTOM);
  const line = data.map((g, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(g.published).toFixed(1)}`).join(""), now = data[index];
  const move = (e: PointerEvent<SVGSVGElement>) => setIndex(Math.min(last, Math.max(0, Math.round(((e.clientX - e.currentTarget.getBoundingClientRect().left - LEFT) / (width - LEFT - RIGHT)) * last))));
  const key = (e: KeyboardEvent) => { const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (step) { e.preventDefault(); setIndex((i) => Math.min(last, Math.max(0, i + step))); } };
  return (
    <Figure
      title="The pile has started to grow much faster"
      note="New vulnerabilities published per month"
      head={["Year", "Published", "Known to be attacked"]}
      rows={YEARS.map((year) => [year, int(published(year)), data.filter((g) => g.month.startsWith(year)).reduce((sum, g) => sum + g.attacked, 0)])}
    >
      <p className="readout" aria-live="polite">{now && <><b>{int(now.published)}</b> in {month(now.month)}{index === last && " (until the 27th)"}, {now.attacked} of them attacked so far</>}</p>
      <div ref={box}>
        <svg width={width} height={HEIGHT} tabIndex={0} role="img" aria-label="Line chart. Use the arrow keys to read single months." onPointerMove={move} onPointerDown={move} onKeyDown={key}>
          {[0, 5000, 10000, 15000, 20000].map((v) => <g key={v}><line className={v ? "grid" : "axis"} x1={LEFT} x2={width - RIGHT} y1={y(v)} y2={y(v)} /><text className="tick" x={LEFT - 8} y={y(v) + 4} textAnchor="end">{compact(v)}</text></g>)}
          {YEARS.map((year, i) => <text key={year} className="tick" x={x(i * 12)} y={HEIGHT - 8} textAnchor={i ? "middle" : "start"}>{year}</text>)}
          <path className="area" d={`${line}L${x(last)} ${y(0)}L${x(0)} ${y(0)}Z`} />
          <path className="line epss" d={line} />
          <line className="cross" x1={x(index)} x2={x(index)} y1={TOP} y2={HEIGHT - BOTTOM} />
          <circle className="dot epss" cx={x(index)} cy={y(now?.published ?? 0)} r={5} />
        </svg>
      </div>
    </Figure>
  );
}
