import { useState } from "react";
import { EffortChart } from "./components/EffortChart";
import { GrowthChart } from "./components/GrowthChart";
import { RuleBuilder } from "./components/RuleBuilder";
import { SpeedChart } from "./components/SpeedChart";
import { day, int, percent } from "./format";
import { findRule, published, results } from "./results";

const REPO = "https://github.com/yirenqiao/patch-first";
const START = results.points.indexOf(5000);

export function App() {
  const [budget, setBudget] = useState(START);
  const { orders, attacked, open, entries, speed, intervals } = results;
  const forecast = Math.round(orders.epss[START] ?? 0), severity = Math.round(orders.cvss[START] ?? 0);
  const listed = entries.reduce((sum, e) => sum + e.entries, 0), fresh = entries.find((e) => e.age === "published in 2026")?.entries ?? 0;
  const thisYear = speed.at(-1)?.bins ?? [], critical = findRule(9, 0), likely = findRule(0, 0.1), [low, high] = intervals.cvss9;

  return (
    <>
      <header>
        <p className="kicker">Data analysis of public vulnerability data, {day(results.last)}</p>
        <h1>What should you patch first?</h1>
        <p className="lead">
          In 2026, {int(published("2026"))} software vulnerabilities were published, {(published("2026") / published("2025")).toFixed(1)} times as many as the year before.
          No team can fix them all, so most teams start with the most severe ones. This page tests that habit on real data.
        </p>
        <p className="finding"><strong>{forecast} instead of {severity}</strong><span>Of the {attacked} open vulnerabilities that were attacked in 2026, 5,000 fixes reach {forecast} if you start with the ones that are most <em>likely</em> to be attacked. If you start with the most <em>severe</em> ones, the same work reaches {severity}.</span></p>
      </header>
      <main>
        <section>
          <h2>The test</h2>
          <p>Go back to {day(results.day)}. {int(open)} vulnerabilities published since 2022 are open, and none of them is on the public list of attacked ones. By {day(results.last)}, {attacked} of them are. Which order of work would have reached them in time? Move the slider, or the pointer over the chart.</p>
          <EffortChart index={budget} onSelect={setBudget} />
          <RuleBuilder />
          <p>The rule “critical only” means {int(critical.fix)} fixes, and {critical.caught} of them come in time. “Likely to be attacked” reaches {likely.caught} with {int(likely.fix)} fixes, {percent(likely.fix / critical.fix)} of the work. {attacked} attacks are not many, so every share has a wide margin: the {percent(critical.caught / attacked)} of “critical only” could also be {percent(low)} or {percent(high)}.</p>
        </section>
        <section>
          <h2>The backlog is only a quarter of the problem</h2>
          <p>Of the {listed} vulnerabilities that joined the list of attacked ones in 2026, {fresh} had been published in the same year. {thisYear[0]} of them were on the list within a day of their publication. Sorting the backlog well does not help with these. Only speed does.</p>
          <SpeedChart />
          <p className="small">Vulnerabilities from 2026 have had less time to be attacked, so their later parts will still grow.</p>
          <GrowthChart />
        </section>
        <section>
          <h2>What to do with this</h2>
          <ol className="advice">
            <li><b>Look at the list of attacked vulnerabilities every day.</b> Whatever you use and find there is fixed now, not in the next monthly round.</li>
            <li><b>Sort the rest by likelihood, not by severity.</b> A threshold of 10% (EPSS) is a good start: {int(likely.fix)} instead of {int(critical.fix)} fixes, for the same result.</li>
            <li><b>Use severity for the second question.</b> It says how bad an attack would be, not whether it comes. Use it to choose between two vulnerabilities that are equally likely.</li>
          </ol>
        </section>
        <section>
          <h2>What this cannot tell you</h2>
          <ul>
            <li>The list of attacked vulnerabilities (KEV) holds what the US agency CISA knows and finds relevant. Other attacks are missing.</li>
            <li>Some of the {attacked} were probably attacked before January without being on the list, and the forecast had already noticed. One stood at {percent(results.highest)}. For attacks that nobody could see coming, the forecast is worse than shown here.</li>
            <li>The test assumes that all fixes are done on {day(results.day)}. In real life they take weeks.</li>
            <li>The severity scores are those of today. A few may have been different in January.</li>
            <li>No company runs all of this software. The order matters for your own part of the list; repeat the test with your inventory.</li>
          </ul>
        </section>
      </main>
      <footer>
        <h2>Data and method</h2>
        <p>
          {int(results.totals.cve)} vulnerabilities from the <a href="https://nvd.nist.gov/">National Vulnerability Database</a>, {int(results.totals.kev)} entries of CISA’s <a href="https://www.cisa.gov/known-exploited-vulnerabilities-catalog">Known Exploited Vulnerabilities catalogue</a>,
          and the <a href="https://www.first.org/epss">EPSS</a> forecasts of {day(results.day)} from FIRST. This page uses the NVD API but is not endorsed or certified by the NVD.
          Vulnerabilities with the same score are not in any order, so the curves count the average of all orders among them.
        </p>
        <p><a href={REPO}>Code, SQL queries and tests on GitHub</a>. A personal project by Yiren Qiao, made with the help of generative AI.</p>
      </footer>
    </>
  );
}
