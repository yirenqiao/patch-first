-- What do attacked vulnerabilities have in common, compared with the others? (shares in percent)
SELECT k.cve IS NOT NULL AS attacked, count(*) AS n, 100.0 * avg(c.attack_vector = 'NETWORK') AS network, 100.0 * avg(c.privileges = 'NONE') AS no_account,
       100.0 * avg(c.user_action = 'NONE') AS no_click
FROM cve c LEFT JOIN kev k USING (cve)
WHERE c.status <> 'Rejected' AND c.score IS NOT NULL AND c.version LIKE '3%'
GROUP BY attacked;
