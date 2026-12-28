import { useState } from "react";
import { chance, int, percent } from "../format";
import { findRule, results, steps } from "../results";

const CVSS = steps("cvss"), EPSS = steps("epss");
const PRESETS = [
  { name: "Critical only", cvss: 9, epss: 0 }, { name: "High and critical", cvss: 7, epss: 0 },
  { name: "Likely to be attacked", cvss: 0, epss: 0.1 }, { name: "High and somewhat likely", cvss: 7, epss: 0.01 },
];

/** Two thresholds, as many teams write them into their policy, and what this policy would have done. */
export function RuleBuilder() {
  const [cvss, setCvss] = useState(9);
  const [epss, setEpss] = useState(0);
  const rule = findRule(cvss, epss);
  return (
    <section className="card" aria-labelledby="rule">
      <h3 id="rule">Try your own rule</h3>
      <p>Most policies are a threshold, not an order. Set yours, and see what it would have meant in 2026.</p>
      <div className="presets" role="group" aria-label="Common rules">
        {PRESETS.map((p) => <button key={p.name} type="button" aria-pressed={p.cvss === cvss && p.epss === epss} onClick={() => { setCvss(p.cvss); setEpss(p.epss); }}>{p.name}</button>)}
      </div>
      <div className="sliders">
        <label htmlFor="cvss">Severity (CVSS) at least <output>{cvss || "any"}</output>
          <input id="cvss" type="range" min={0} max={CVSS.length - 1} value={CVSS.indexOf(cvss)} aria-valuetext={cvss ? String(cvss) : "any"} onChange={(e) => setCvss(CVSS[Number(e.target.value)] ?? 0)} /></label>
        <label htmlFor="epss">Chance of an attack in 30 days (EPSS) at least <output>{epss ? chance(epss) : "any"}</output>
          <input id="epss" type="range" min={0} max={EPSS.length - 1} value={EPSS.indexOf(epss)} aria-valuetext={epss ? chance(epss) : "any"} onChange={(e) => setEpss(EPSS[Number(e.target.value)] ?? 0)} /></label>
      </div>
      <dl className="outcome" aria-live="polite">
        <div><dt>You would have to fix</dt><dd><b>{int(rule.fix)}</b><Meter share={rule.fix / results.open} label={`${percent(rule.fix / results.open)} of all open ones`} /></dd></div>
        <div><dt>Attacked later, fixed in time</dt><dd><b>{rule.caught} of {results.attacked}</b><Meter share={rule.caught / results.attacked} label={percent(rule.caught / results.attacked)} /></dd></div>
        <div><dt>Fixes for each hit</dt><dd><b>{rule.caught ? int(rule.fix / rule.caught) : "no hit"}</b></dd></div>
      </dl>
    </section>
  );
}

function Meter({ share, label }: { share: number; label: string }) {
  return <><span className="meter"><i style={{ width: `${Math.max(share * 100, share ? 0.6 : 0)}%` }} /></span><small>{label}</small></>;
}
