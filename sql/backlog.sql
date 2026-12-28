-- The question of the test: it is 1 January 2026. These are the vulnerabilities published since 2022 that nobody had listed as attacked yet.
-- "attacked" says whether CISA listed them later, between that day and the last day of the data.
SELECT c.cve, coalesce(c.score, 0) AS cvss, coalesce(e.probability, 0) AS epss, k.cve IS NOT NULL AS attacked
FROM cve c LEFT JOIN kev k ON k.cve = c.cve LEFT JOIN epss e ON e.cve = c.cve
WHERE c.status <> 'Rejected' AND c.published < :day AND (k.added IS NULL OR k.added >= :day);
