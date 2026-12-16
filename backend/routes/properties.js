const express = require('express');
const pool = require('../db');

const router = express.Router();

const FILTERS = {
  city: 'L_City = ?',
  zipcode: 'L_Zip = ?',
  minPrice: 'L_SystemPrice >= ?',
  maxPrice: 'L_SystemPrice <= ?',
  beds: 'L_Keyword2 >= ?',
  baths: 'LM_Dec_3 >= ?',
};
const SORT_COLUMNS = ['L_SystemPrice', 'ListingContractDate', 'LM_Int2_3', 'L_Keyword2'];
const SORT_ORDERS = ['asc', 'desc'];
const ALLOWED_PARAMS = ['limit', 'offset', 'sortBy', 'sortOrder', ...Object.keys(FILTERS)];
const MAX_LIMIT = 100;

const INTEGER = /^\d+$/;
const NUMBER = /^\d+(\.\d+)?$/;
const ZIPCODE = /^\d{5}$/;
const LISTING_ID = /^\d{1,15}$/;

const COLUMNS = `
  id,
  L_ListingID   AS listingId,
  L_Address     AS address,
  L_City        AS city,
  L_State       AS state,
  L_Zip         AS zipcode,
  L_SystemPrice AS price,
  L_Keyword2    AS beds,
  CAST(LM_Dec_3 AS DOUBLE) AS baths,
  LM_Int2_3     AS sqft,
  L_Photos      AS photos`;

function validate(query) {
  for (const [key, value] of Object.entries(query)) {
    if (!ALLOWED_PARAMS.includes(key)) return `Unknown parameter "${key}". Allowed: ${ALLOWED_PARAMS.join(', ')}`;
    if (typeof value !== 'string') return `${key} must be a single value`;
  }

  const { limit, offset, city, zipcode, minPrice, maxPrice, beds, baths, sortBy, sortOrder } = query;

  if (sortBy !== undefined && !SORT_COLUMNS.includes(sortBy)) {
    return `sortBy must be one of: ${SORT_COLUMNS.join(', ')}`;
  }
  if (sortOrder !== undefined && !SORT_ORDERS.includes(sortOrder)) return 'sortOrder must be asc or desc';

  if (limit !== undefined && (!INTEGER.test(limit) || Number(limit) < 1 || Number(limit) > MAX_LIMIT)) {
    return `limit must be an integer between 1 and ${MAX_LIMIT}`;
  }
  if (offset !== undefined && !INTEGER.test(offset)) return 'offset must be a non-negative integer';

  if (city !== undefined && (city.trim() === '' || city.length > 100)) return 'city must be a non-empty string';
  if (zipcode !== undefined && !ZIPCODE.test(zipcode.trim())) return 'zipcode must be a 5-digit ZIP code';

  if (minPrice !== undefined && !NUMBER.test(minPrice)) return 'minPrice must be a non-negative number';
  if (maxPrice !== undefined && !NUMBER.test(maxPrice)) return 'maxPrice must be a non-negative number';
  if (minPrice !== undefined && maxPrice !== undefined && Number(minPrice) > Number(maxPrice)) {
    return 'minPrice cannot be greater than maxPrice';
  }

  if (beds !== undefined && !INTEGER.test(beds)) return 'beds must be a non-negative integer';
  if (baths !== undefined && !NUMBER.test(baths)) return 'baths must be a non-negative number';

  return null;
}

router.get('/', async (req, res) => {
  const error = validate(req.query);
  if (error) return res.status(400).json({ error });

  // only add filters that were sent and use ? so user input never goes straight into the sql
  const conditions = [];
  const params = [];
  for (const [name, condition] of Object.entries(FILTERS)) {
    const value = req.query[name];
    if (value === undefined) continue;
    conditions.push(condition);
    params.push(name === 'city' || name === 'zipcode' ? value.trim() : Number(value));
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const limit = Number(req.query.limit ?? 20);
  const offset = Number(req.query.offset ?? 0);
  const { sortBy, sortOrder = 'asc' } = req.query;
  // sortBy is safe to put in the sql because validate only allows whitelisted columns
  // id breaks ties so the same row never shows up on two pages
  const orderBy = sortBy ? `${sortBy} ${sortOrder.toUpperCase()}, id` : 'id';

  try {
    const [rows] = await pool.query(
      `SELECT ${COLUMNS} FROM rets_property ${where} ORDER BY ${orderBy} LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM rets_property ${where}`, params);

    res.json({ total, limit, offset, results: rows });
  } catch (err) {
    console.error('GET /api/properties failed:', err.message);
    res.status(500).json({ error: 'Failed to fetch properties' });
  }
});

function validateListingId(id) {
  return LISTING_ID.test(id) ? null : 'Listing ID must be a numeric value of at most 15 digits';
}

router.get('/:id/openhouses', async (req, res) => {
  const { id } = req.params;
  const error = validateListingId(id);
  if (error) return res.status(400).json({ error });

  try {
    const [property] = await pool.query('SELECT 1 FROM rets_property WHERE L_ListingID = ? LIMIT 1', [id]);
    if (property.length === 0) {
      return res.status(404).json({ error: `No property found with listing ID ${id}` });
    }

    const [openHouses] = await pool.query(
      `SELECT id, L_ListingID AS listingId, DATE_FORMAT(OpenHouseDate, '%Y-%m-%d') AS date, OH_StartTime AS startTime,
              OH_EndTime AS endTime, all_data AS allData
       FROM rets_openhouse
       WHERE L_ListingID = ?
       ORDER BY OpenHouseDate, OH_StartTime`,
      [id]
    );

    res.json(openHouses);
  } catch (err) {
    console.error(`GET /api/properties/${id}/openhouses failed:`, err.message);
    res.status(500).json({ error: 'Failed to fetch open houses' });
  }
});

router.get('/:id', async (req, res) => {
  const { id } = req.params;
  const error = validateListingId(id);
  if (error) return res.status(400).json({ error });

  try {
    const [rows] = await pool.query('SELECT * FROM rets_property WHERE L_ListingID = ? LIMIT 1', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: `No property found with listing ID ${id}` });
    }

    res.json(rows[0]);
  } catch (err) {
    console.error(`GET /api/properties/${id} failed:`, err.message);
    res.status(500).json({ error: 'Failed to fetch property' });
  }
});

module.exports = router;
