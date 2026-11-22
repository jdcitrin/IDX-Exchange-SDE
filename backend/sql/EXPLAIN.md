# EXPLAIN analysis

Most complex filter query the app runs (city + price range + beds + baths, sorted by price):

```sql
EXPLAIN SELECT id FROM rets_property
WHERE L_City = 'Los Angeles' AND L_SystemPrice BETWEEN 500000 AND 1500000
  AND L_Keyword2 >= 3 AND LM_Dec_3 >= 2
ORDER BY L_SystemPrice, id LIMIT 20;
```

## Output

| | id | select_type | table | type | possible_keys | key | key_len | rows | filtered | Extra |
|---|---|---|---|---|---|---|---|---|---|---|
| Before | 1 | SIMPLE | rets_property | range | idx_L_City, idx_L_SystemPrice, idx_L_Keyword2, idx_LM_Dec_3 | idx_L_SystemPrice | 5 | 18989 | 2.64 | Using index condition; Using where |
| After | 1 | SIMPLE | rets_property | range | ... , idx_city_price | idx_city_price | 208 | 2217 | 25.00 | Using index condition; Using where |

## What each column means

| Column | Meaning |
|---|---|
| id | Which SELECT in the query this row describes. 1 because there is only one |
| select_type | Kind of SELECT. SIMPLE means no subqueries or unions |
| table | Table being read |
| partitions | Table partitions used. NULL because the table is not partitioned |
| type | How rows are found. Best to worst: const, eq_ref, ref, range, index, ALL. `range` means an index is scanned over a range of values; `ALL` would be a full table scan |
| possible_keys | Indexes MySQL could use for this query |
| key | Index MySQL actually chose. NULL would mean no index was used |
| key_len | Bytes of the index used. 5 = only the price column; 208 = city (50 chars) + price, so both columns of the composite index are used |
| ref | Columns or constants compared to the index. NULL for range scans |
| rows | MySQL's estimate of how many rows it must examine. Lower is better |
| filtered | Estimated percent of examined rows that survive the rest of the WHERE clause |
| Extra | Additional details. `Using index condition` means filtering happens inside the index; `Using where` means remaining conditions are checked on each row; `Using filesort` would mean an extra sort step |

## Findings

- Before: MySQL could only use one single-column index. It picked the price index and had to read 4,307 rows to find 20 Los Angeles homes.
- A composite index on (L_City, L_SystemPrice) matches the most common filter combination: an exact city plus a price range, sorted by price. MySQL narrows by city and price at the same time, and the rows are already in price order, so no sort is needed.
- Sorting by date listed (new in week 9) scanned and sorted the whole table, so ListingContractDate got its own index.

## Indexes added (composite_indexes.sql)

```sql
CREATE INDEX idx_city_price   ON rets_property (L_City, L_SystemPrice);
CREATE INDEX idx_zip_price    ON rets_property (L_Zip, L_SystemPrice);
CREATE INDEX idx_listing_date ON rets_property (ListingContractDate);
```

## Measured with EXPLAIN ANALYZE (warm cache)

| Query | Before | After |
|---|---|---|
| City + price + beds + baths, sorted by price | 87 ms, 4,307 rows read | 1.1 ms, 183 rows read |
| COUNT(*) for the same filters | 54 ms | 9 ms |
| ZIP + price, sorted by price | 2.6 ms | 0.016 ms (covering index, no table reads) |
| All properties sorted by date listed | 180 ms (full table scan + sort) | 10 ms |
