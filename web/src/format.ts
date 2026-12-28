export const int = (n: number): string => Math.round(n).toLocaleString("en-GB");
export const percent = (share: number): string => `${Math.round(share * 100)}%`;
export const compact = (n: number): string => (n >= 1000 ? `${n / 1000}K` : String(n));
/** 0.1 -> "10%", 0.001 -> "0.1%" */
export const chance = (p: number): string => `${Number((p * 100).toFixed(1))}%`;
export const month = (iso: string): string => new Date(`${iso}-01T00:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
export const day = (iso: string): string => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** Index of the entry of a sorted list that is closest to a value. */
export function nearest(sorted: number[], value: number): number {
  let best = 0;
  sorted.forEach((x, i) => { if (Math.abs(x - value) < Math.abs((sorted[best] ?? 0) - value)) best = i; });
  return best;
}
