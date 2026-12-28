"""Step 3: answer the questions with the SQL files in sql/ and write one small JSON file for the web page.

The main question: it is 1 January 2026 and you can only fix some of the open vulnerabilities. In which order should you go?
Every order is judged by the attacks that became known afterwards, so no order can look into the future.
"""
import json
import math
import sqlite3
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DAY, LAST = "2026-01-01", "2026-12-27"
CVSS_STEPS = [0, 4, 5, 6, 7, 7.5, 8, 8.5, 9, 9.5]
EPSS_STEPS = [0, 0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5]


def query(db: sqlite3.Connection, name: str) -> list[dict]:
    db.row_factory = sqlite3.Row
    return [dict(r) for r in db.execute((ROOT / "sql" / f"{name}.sql").read_text(encoding="utf-8"), {"day": DAY})]


def interval(hits: int, n: int, z: float = 1.96) -> tuple[float, float]:
    """95% interval of a share (Wilson). With 69 attacks a single percentage would look more exact than it is."""
    if not n:
        return 0.0, 0.0
    p, d = hits / n, 1 + z * z / n
    middle, half = (p + z * z / (2 * n)) / d, z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return max(0.0, middle - half), min(1.0, middle + half)


def curve(rows: list[dict], key, points: list[int]) -> list[float]:
    """Attacks caught after fixing the first n in this order. Rows that the key cannot tell apart share their attacks evenly:
    thousands have a CVSS of exactly 9.8, and their order in the file must not decide anything."""
    groups: dict = {}
    for r in rows:
        g = groups.setdefault(key(r), [0, 0])
        g[0] += 1
        g[1] += r["attacked"]
    out, done, caught, left = [], 0, 0.0, iter(points)
    want = next(left, None)
    for _, (n, hits) in sorted(groups.items(), reverse=True):
        while want is not None and want <= done + n:
            out.append(round(caught + hits * (want - done) / n, 2))
            want = next(left, None)
        done, caught = done + n, caught + hits
    return out


def rule(rows: list[dict], cvss: float, epss: float) -> dict:
    picked = [r["attacked"] for r in rows if r["cvss"] >= cvss and r["epss"] >= epss]
    return {"cvss": cvss, "epss": epss, "fix": len(picked), "caught": sum(picked)}


def analyse(db: sqlite3.Connection) -> dict:
    rows = query(db, "backlog")
    attacked = sum(r["attacked"] for r in rows)
    points = sorted({0, *range(250, 5000, 250), *range(5000, 40001, 1000)} & set(range(len(rows) + 1)))
    speed: dict = {}
    for r in query(db, "speed"):
        bins = speed.setdefault(r["year"], [0, 0, 0, 0, 0])
        bins[0 if r["days"] <= 1 else 1 if r["days"] <= 7 else 2 if r["days"] <= 30 else 3 if r["days"] <= 365 else 4] += 1
    return {
        "day": DAY, "last": LAST, "open": len(rows), "attacked": attacked, "highest": round(max(r["epss"] for r in rows if r["attacked"]), 3),
        "totals": {t: db.execute(f"SELECT count(*) FROM {t}").fetchone()[0] for t in ("cve", "kev", "epss")},
        "points": points,
        "orders": {"epss": curve(rows, lambda r: r["epss"], points), "cvss": curve(rows, lambda r: r["cvss"], points),
                   "random": [round(attacked * p / len(rows), 2) for p in points]},
        "rules": [rule(rows, c, e) for c in CVSS_STEPS for e in EPSS_STEPS],
        "intervals": {name: [round(x, 3) for x in interval(rule(rows, c, e)["caught"], attacked)] for name, c, e in (("cvss9", 9, 0), ("epss10", 0, 0.1))},
        "growth": query(db, "growth"), "speed": [{"year": y, "bins": b} for y, b in sorted(speed.items())],
        "entries": query(db, "entries"), "traits": [{k: round(v, 1) for k, v in r.items()} for r in query(db, "traits")], "vendors": query(db, "vendors"),
    }


if __name__ == "__main__":
    result = analyse(sqlite3.connect(ROOT / "data" / "patch.db"))
    target = ROOT / "web" / "src" / "results.json"
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps(result, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"{result['open']} open, {result['attacked']} attacked later -> {target.relative_to(ROOT)}")
