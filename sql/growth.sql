-- Vulnerabilities published per month, without the rejected ones, and how many of them are known to have been attacked by now.
SELECT substr(c.published, 1, 7) AS month, count(*) AS published, sum(coalesce(c.score, 0) >= 9) AS critical, count(k.cve) AS attacked
FROM cve c LEFT JOIN kev k USING (cve)
WHERE c.status <> 'Rejected'
GROUP BY month ORDER BY month;
