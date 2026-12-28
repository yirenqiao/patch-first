-- How old were the vulnerabilities that entered the catalogue during the test period?
SELECT CASE WHEN c.cve IS NULL THEN 'published before 2022' WHEN c.published < :day THEN 'published 2022 to 2025' ELSE 'published in 2026' END AS age, count(*) AS entries
FROM kev k LEFT JOIN cve c USING (cve) WHERE k.added >= :day GROUP BY age;
