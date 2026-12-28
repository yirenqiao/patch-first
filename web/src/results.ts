import raw from "./results.json";

export type Order = "epss" | "cvss" | "random";
export interface Rule { cvss: number; epss: number; fix: number; caught: number }
export interface Results {
  day: string; last: string; open: number; attacked: number; highest: number;
  totals: { cve: number; kev: number; epss: number };
  points: number[]; orders: Record<Order, number[]>;
  rules: Rule[]; intervals: Record<"cvss9" | "epss10", [number, number]>;
  growth: { month: string; published: number; critical: number; attacked: number }[];
  speed: { year: string; bins: number[] }[];
  entries: { age: string; entries: number }[];
  traits: { attacked: number; n: number; network: number; no_account: number; no_click: number }[];
  vendors: { vendor: string; entries: number; this_year: number; ransomware: number }[];
}
export const results = raw as unknown as Results;

export const steps = (key: "cvss" | "epss"): number[] => [...new Set(results.rules.map((r) => r[key]))].sort((a, b) => a - b);

export function findRule(cvss: number, epss: number): Rule {
  const rule = results.rules.find((r) => r.cvss === cvss && r.epss === epss);
  if (!rule) throw new Error(`no result for CVSS ${cvss} and EPSS ${epss}`);
  return rule;
}

/** Vulnerabilities published in a year. */
export const published = (year: string): number => results.growth.filter((g) => g.month.startsWith(year)).reduce((sum, g) => sum + g.published, 0);
