-- Days between publication and the entry in the catalogue of attacked vulnerabilities, by the year of publication.
-- A negative number means: the attack was known before the vulnerability had been published in full.
SELECT substr(c.published, 1, 4) AS year, CAST(julianday(k.added) - julianday(c.published) AS INTEGER) AS days
FROM cve c JOIN kev k USING (cve);
