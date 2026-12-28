# What should you patch first?

In 2026, 126,126 software vulnerabilities were published, 2.6 times as many as in 2025. Nobody can fix them all. Most teams start with the most severe ones. This project tests that habit on public data.

**The answer: going by likelihood reaches three times as many of the vulnerabilities that are attacked later.** Of the 69 open vulnerabilities that were attacked in 2026, 5,000 fixes reach 24 if you go by likelihood (EPSS), and 8 if you go by severity (CVSS).

**[Open the page](https://yirenqiao.github.io/patch-first/)** and try your own rule.

[![The page: three curves show how many attacked vulnerabilities each order of work reaches](docs/page.png)](https://yirenqiao.github.io/patch-first/)

## The question and the test

It is 1 January 2026. 141,385 vulnerabilities published since 2022 are open, and none of them is on the public list of attacked ones. By 27 December, 69 of them are. Which order of work would have reached them? The orders only use the forecast of 1 January, so they cannot look into the future.

| Rule | Fixes | Reached | Fixes for each hit |
|---|---|---|---|
| CVSS 7 or higher | 72,436 | 55 of 69 | 1,317 |
| CVSS 9 or higher ("critical only") | 20,134 | 20 of 69 | 1,007 |
| EPSS 10% or higher | 4,174 | 21 of 69 | 199 |
| CVSS 7 and EPSS 1% | 11,428 | 27 of 69 | 423 |

Two more findings:

- **The backlog is only a quarter of the problem.** Of the 383 vulnerabilities that joined the list in 2026, 286 had been published in the same year, and 116 of these were on it within a day. For them, only speed helps.
- **What this means for a policy**: check the list of attacked vulnerabilities every day, sort the rest by likelihood, and use severity to choose between equals.

## What to be careful about

- 69 attacks are few. The 29% that "critical only" reaches could also be 20% or 41% (95% interval).
- The list (KEV) holds what the US agency CISA knows and finds relevant. Some of the 69 were probably attacked before January without being listed, and the forecast had already noticed. One stood at 94%.
- The severity scores are those of today, and the test assumes that all fixes are done on 1 January.
- No company runs all of this software. Repeat the test with your own inventory.

## How it works

```
NVD API ─┐
CISA KEV ─┼─ pipeline/download.py ─ data/raw ─ pipeline/load.py ─ SQLite ─ sql/*.sql ─ pipeline/analyse.py
EPSS ────┘                                                                                   │
                                                          web/ (React, TypeScript) ─ results.json
                                                                    │
                                              GitHub Pages, or the container (nginx)
```

- **Data**: 277,366 vulnerabilities in 61 windows of 30 days. A broken download continues where it stopped. The raw files are in the repository, so every number can be calculated again.
- **SQL**: one file for each question, with a comment that says what it asks.
- **Equal scores**: thousands of vulnerabilities have a CVSS score of exactly 9.8. Their order in the file must not decide anything, so the curves count the average of all orders among them.
- **Page**: React and TypeScript without a chart library. Every chart can be read with the keyboard and has its numbers as a table. Light and dark, computer and phone.
- **Container**: 82 MB, no root user, read-only file system, strict content security policy.

## Run it

```bash
cd web && npm ci && npm run dev          # the page
docker compose up --build                # or the container: http://localhost:8080
```

Calculate everything again (Python 3.11 or later, nothing to install):

```bash
python pipeline/download.py              # only if you want new raw data; about 20 minutes, faster with a free NVD_API_KEY
python pipeline/load.py
python pipeline/analyse.py
```

## Tests

| | What is checked |
|---|---|
| `pytest` (12) | the queries with rows whose answers are known, the curves, the interval, that the published result comes out of the raw data again, and that the download keeps to the limit of the NVD |
| `npm test` (7) | the page says what the data says, sliders and buttons, the numbers fit together |
| `npm run e2e` (5 on 3 devices) | a real browser: keyboard, pointer, screen width, accessibility (WCAG 2.2 AA, with axe) |

GitHub Actions runs all of them on every push, once more against the running container, and then publishes the page and the image.

## Sources and licence

- [National Vulnerability Database](https://nvd.nist.gov/) (NIST). This product uses the NVD API but is not endorsed or certified by the NVD.
- [Known Exploited Vulnerabilities catalogue](https://www.cisa.gov/known-exploited-vulnerabilities-catalog) (CISA, CC0), as of 23 December 2026
- [EPSS](https://www.first.org/epss) scores of 1 January 2026 (FIRST)

Code: [Apache-2.0](LICENSE). A personal project by [Yiren Qiao](https://github.com/yirenqiao), made with the help of generative AI.
