import { useState } from "react";
import { percent } from "../format";
import { results } from "../results";
import { Figure } from "./Figure";

const BINS = ["Within a day", "Within a week", "Within a month", "Within a year", "Later"];

export function SpeedChart() {
  const [shown, setShown] = useState<[number, number]>([results.speed.length - 1, 0]);
  const row = results.speed[shown[0]], total = row?.bins.reduce((a, b) => a + b, 0) ?? 0, value = row?.bins[shown[1]] ?? 0;
  return (
    <Figure
      title="Attackers do not wait"
      note="Time from the publication of a vulnerability to its entry in the list of attacked ones, by year of publication"
      head={["Published in", ...BINS]}
      rows={results.speed.map((s) => [s.year, ...s.bins])}
    >
      <ul className="legend">{BINS.map((b, i) => <li key={b}><i className={`ord o${i}`} />{b}</li>)}</ul>
      <div className="stacks">
        {results.speed.map((s, r) => {
          const sum = s.bins.reduce((a, b) => a + b, 0);
          return (
            <div className="stack" key={s.year}>
              <span>{s.year}</span>
              <div>
                {s.bins.map((n, b) => n > 0 && (
                  <button key={b} type="button" className={`ord o${b}`} style={{ flexGrow: n }} aria-label={`${s.year}, ${BINS[b]?.toLowerCase()}: ${n} of ${sum}, ${percent(n / sum)}`}
                    onPointerEnter={() => setShown([r, b])} onFocus={() => setShown([r, b])} onClick={() => setShown([r, b])}>{n / sum >= 0.12 ? percent(n / sum) : ""}</button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      <p className="readout" aria-live="polite"><b>{value} of {total}</b> attacked vulnerabilities from {row?.year}: {BINS[shown[1]]?.toLowerCase()}</p>
    </Figure>
  );
}
