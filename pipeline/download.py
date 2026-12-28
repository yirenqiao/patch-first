"""Step 1: download the public data.

NVD   every vulnerability (CVE) published since 1 January 2022, from the API of the US National Vulnerability Database
KEV   the catalogue of vulnerabilities that are known to have been exploited, from CISA (US Cybersecurity and Infrastructure Security Agency)
EPSS  the forecasts of 1 January 2026: how likely is it that a vulnerability is attacked in the next 30 days? From FIRST

Each window of 30 days becomes one small file in data/raw, so a broken download continues where it stopped.
"""
import csv
import datetime as dt
import gzip
import json
import os
import threading
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

RAW = Path(__file__).resolve().parents[1] / "data" / "raw"
NVD = "https://services.nvd.nist.gov/rest/json/cves/2.0"
KEV = "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json"
EPSS = "https://epss.empiricalsecurity.com/epss_scores-2026-01-01.csv.gz"
START, END = dt.date(2022, 1, 1), dt.date(2026, 12, 28)          # END is not included
FIELDS = ["cve", "published", "status", "source", "score", "severity", "version", "scored_by", "attack_vector", "privileges", "user_action", "cwe", "vendor", "product", "kev_added"]
KEY = os.environ.get("NVD_API_KEY", "")                          # free, from https://nvd.nist.gov/developers/request-an-api-key
PAUSE = 0.7 if KEY else 6.5                                      # the NVD allows 50 requests in 30 seconds with a key, and 5 without one
_gate, _next = threading.Lock(), [0.0]


def get(url: str) -> dict:
    for attempt in range(8):
        with _gate:                                   # all threads wait here together, so the pause holds for the whole program
            wait = _next[0] - time.time()
            if wait > 0:
                time.sleep(wait)
            _next[0] = time.time() + PAUSE
        try:
            request = urllib.request.Request(url, headers={"apiKey": KEY} if KEY and url.startswith(NVD) else {})
            with urllib.request.urlopen(request, timeout=120) as reply:
                return json.load(reply)
        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError, ConnectionError) as error:
            print("again:", str(error)[:80], flush=True)
            time.sleep(10 * (attempt + 1))
    raise SystemExit(f"no answer: {url}")


def score(metrics: dict) -> tuple:
    """The newest CVSS version that exists; within it the score of the NVD before the one of the maker."""
    for key in ("cvssMetricV31", "cvssMetricV30", "cvssMetricV40", "cvssMetricV2"):
        found = sorted(metrics.get(key, []), key=lambda m: m["type"] != "Primary")
        if found:
            m, d = found[0], found[0]["cvssData"]
            return (d["baseScore"], d.get("baseSeverity") or m.get("baseSeverity", ""), d["version"], "NVD" if m["source"] == "nvd@nist.gov" else "maker",
                    d.get("attackVector") or d.get("accessVector", ""), d.get("privilegesRequired", ""), d.get("userInteraction", ""))
    return ("", "", "", "", "", "", "")


def row(cve: dict) -> list:
    cwe = next((d["value"] for w in cve.get("weaknesses", []) for d in w["description"] if d["value"].startswith("CWE-")), "")
    cpe = next((m["criteria"].split(":") for c in cve.get("configurations", []) for n in c["nodes"] for m in n["cpeMatch"]), [""] * 6)
    return [cve["id"], cve["published"][:10], cve["vulnStatus"], cve.get("sourceIdentifier", ""), *score(cve.get("metrics", {})), cwe, cpe[3], cpe[4], cve.get("cisaExploitAdd", "")]


def window(start: dt.date) -> None:
    end = min(start + dt.timedelta(days=30), END)
    target = RAW / f"nvd_{start}.csv.gz"
    if target.exists():
        return
    rows, at, total = [], 0, 1
    while at < total:
        page = get(f"{NVD}?pubStartDate={start}T00:00:00.000&pubEndDate={end - dt.timedelta(days=1)}T23:59:59.999&resultsPerPage=2000&startIndex={at}")
        rows += [row(v["cve"]) for v in page["vulnerabilities"]]
        total, at = page["totalResults"], at + 2000
    assert len(rows) == total, (start, len(rows), total)
    part = target.with_suffix(".part")
    with gzip.open(part, "wt", newline="", encoding="utf-8") as f:
        csv.writer(f).writerows([FIELDS, *rows])
    part.rename(target)
    print(start, total, flush=True)


if __name__ == "__main__":
    RAW.mkdir(parents=True, exist_ok=True)
    (RAW / "kev.json").write_text(json.dumps(get(KEV), indent=1), encoding="utf-8")
    with urllib.request.urlopen(urllib.request.Request(EPSS, headers={"User-Agent": "python"}), timeout=120) as reply:
        (RAW / "epss_2026-01-01.csv.gz").write_bytes(reply.read())
    days = [START + dt.timedelta(days=n) for n in range(0, (END - START).days, 30)]
    with ThreadPoolExecutor(4) as pool:
        list(pool.map(window, days))
    print("done", len(list(RAW.glob("nvd_*.csv.gz"))), "files")
