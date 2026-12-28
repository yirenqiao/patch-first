"""The queries and the calculations, checked with a handful of rows whose answers can be worked out by hand."""
import json
import math
import sqlite3
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "pipeline"))
import analyse as a  # noqa: E402
import download as d  # noqa: E402

SCHEMA = (ROOT / "pipeline" / "load.py").read_text(encoding="utf-8").split('executescript("""')[1].split('""")')[0]


@pytest.fixture
def db():
    db = sqlite3.connect(":memory:")
    db.executescript(SCHEMA)

    def cve(name, published, score, kev=None, epss=None, status="Analyzed"):
        db.execute("INSERT INTO cve (cve, published, status, score, version, attack_vector, privileges, user_action) VALUES (?,?,?,?,'3.1','NETWORK','NONE','NONE')", (name, published, status, score))
        if kev:
            db.execute("INSERT INTO kev VALUES (?, 'Maker', 'Thing', ?, '', 'Unknown', '')", (name, kev))
        if epss is not None:
            db.execute("INSERT INTO epss VALUES (?, ?, 0)", (name, epss))
    cve("open", "2025-03-01", 9.8, epss=0.01)
    cve("attacked later", "2025-03-01", 5.0, kev="2026-02-01", epss=0.4)
    cve("attacked on the day itself", "2024-03-01", None, kev="2026-01-01")
    cve("already known", "2025-03-01", 9.8, kev="2025-06-01", epss=0.9)
    cve("rejected", "2025-03-01", 9.8, epss=0.9, status="Rejected")
    cve("too new", "2026-01-01", 9.8, kev="2026-01-02", epss=0.9)
    db.execute("INSERT INTO kev VALUES ('old one', 'Maker', 'Thing', '2026-05-05', '', 'Known', '')")
    return db


def test_only_what_was_open_on_that_day_counts(db):
    rows = {r["cve"]: r for r in a.query(db, "backlog")}
    assert set(rows) == {"open", "attacked later", "attacked on the day itself"}
    assert [rows[k]["attacked"] for k in ("open", "attacked later", "attacked on the day itself")] == [0, 1, 1]
    assert (rows["attacked on the day itself"]["cvss"], rows["attacked on the day itself"]["epss"]) == (0, 0)          # no score is the lowest score


def test_entries_by_age(db):
    assert {r["age"]: r["entries"] for r in a.query(db, "entries")} == {"published before 2022": 1, "published 2022 to 2025": 2, "published in 2026": 1}


def test_growth_leaves_out_the_rejected(db):
    assert {r["month"]: (r["published"], r["critical"], r["attacked"]) for r in a.query(db, "growth")} == {"2024-03": (1, 0, 1), "2025-03": (3, 2, 2), "2026-01": (1, 1, 1)}


def test_curve_shares_the_hits_among_equal_scores():
    rows = [{"s": 9, "attacked": 1}] + [{"s": 9, "attacked": 0}] * 3 + [{"s": 5, "attacked": 1}, {"s": 5, "attacked": 0}]
    assert a.curve(rows, lambda r: r["s"], [0, 1, 2, 4, 5, 6]) == [0, 0.25, 0.5, 1, 1.5, 2]


def test_curve_does_not_depend_on_the_order_of_the_file():
    rows = [{"s": i % 3, "attacked": int(i % 7 == 0)} for i in range(60)]
    points = list(range(0, 61, 5))
    assert a.curve(rows, lambda r: r["s"], points) == a.curve(rows[::-1], lambda r: r["s"], points)


@pytest.mark.parametrize("hits, n, low, high", [(20, 69, 0.196, 0.406), (0, 10, 0, 0.278), (10, 10, 0.722, 1)])
def test_interval(hits, n, low, high):
    assert a.interval(hits, n) == pytest.approx((low, high), abs=0.001)
    assert a.interval(0, 0) == (0, 0)


def test_the_score_of_the_nvd_comes_before_the_one_of_the_maker():
    data = lambda s: {"baseScore": s, "baseSeverity": "HIGH", "version": "3.1", "attackVector": "NETWORK"}          # noqa: E731
    metrics = {"cvssMetricV2": [{"type": "Primary", "source": "nvd@nist.gov", "cvssData": data(1.0)}],
               "cvssMetricV31": [{"type": "Secondary", "source": "maker@example.com", "cvssData": data(7.0)}, {"type": "Primary", "source": "nvd@nist.gov", "cvssData": data(8.0)}]}
    assert d.score(metrics)[:4] == (8.0, "HIGH", "3.1", "NVD")
    assert d.score({})[0] == ""


def test_windows_leave_no_day_out():
    days = [d.START + d.dt.timedelta(days=n) for n in range(0, (d.END - d.START).days, 30)]
    assert all(b - x == d.dt.timedelta(days=30) for x, b in zip(days, days[1:])) and (d.END - days[-1]).days <= 30


# ---------------------------------------------------------------- the real result that the page shows
def test_the_published_result_is_what_the_data_gives():
    import subprocess
    before = json.loads((ROOT / "web/src/results.json").read_text(encoding="utf-8"))
    subprocess.run([sys.executable, str(ROOT / "pipeline" / "load.py")], check=True, capture_output=True)
    assert a.analyse(sqlite3.connect(ROOT / "data" / "patch.db")) == before
    assert before["open"] == next(r["fix"] for r in before["rules"] if r["cvss"] == 0 and r["epss"] == 0)
    assert all(not math.isnan(v) for values in before["orders"].values() for v in values)


def test_the_download_keeps_to_the_limit_of_the_nvd():
    """At most 5 requests in 30 seconds without a key, and 50 with one."""
    allowed = 50 if d.KEY else 5
    assert math.floor(30 / d.PAUSE) + 1 <= allowed
