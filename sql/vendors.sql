-- The makers with the most entries in the whole catalogue.
SELECT vendor, count(*) AS entries, sum(added >= :day) AS this_year, sum(ransomware = 'Known') AS ransomware
FROM kev GROUP BY vendor ORDER BY entries DESC, vendor LIMIT 10;
