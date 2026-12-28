"""Step 2: put the downloaded files into one SQLite database, without changing any value."""
import csv
import gzip
import json
import sqlite3
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW, DB = ROOT / "data" / "raw", ROOT / "data" / "patch.db"
DB.unlink(missing_ok=True)
db = sqlite3.connect(DB)
db.executescript("""
CREATE TABLE cve (cve TEXT PRIMARY KEY, published TEXT, status TEXT, source TEXT, score REAL, severity TEXT, version TEXT, scored_by TEXT,
                  attack_vector TEXT, privileges TEXT, user_action TEXT, cwe TEXT, vendor TEXT, product TEXT, kev_added TEXT);
CREATE TABLE kev (cve TEXT PRIMARY KEY, vendor TEXT, product TEXT, added TEXT, due TEXT, ransomware TEXT, cwe TEXT);
CREATE TABLE epss (cve TEXT PRIMARY KEY, probability REAL, percentile REAL);          -- the forecasts of 1 January 2026
""")
for file in sorted(RAW.glob("nvd_*.csv.gz")):
    with gzip.open(file, "rt", newline="", encoding="utf-8") as f:
        db.executemany("INSERT INTO cve VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)", ([v or None for v in r] for r in list(csv.reader(f))[1:]))
for v in json.loads((RAW / "kev.json").read_text(encoding="utf-8"))["vulnerabilities"]:
    db.execute("INSERT INTO kev VALUES (?,?,?,?,?,?,?)", (v["cveID"], v["vendorProject"], v["product"], v["dateAdded"], v["dueDate"], v["knownRansomwareCampaignUse"], ",".join(v["cwes"])))
with gzip.open(RAW / "epss_2026-01-01.csv.gz", "rt", encoding="utf-8") as f:
    next(f)
    db.executemany("INSERT INTO epss VALUES (?,?,?)", list(csv.reader(f))[1:])
db.commit()
for table in ("cve", "kev", "epss"):
    print(table, db.execute(f"SELECT count(*) FROM {table}").fetchone()[0])
