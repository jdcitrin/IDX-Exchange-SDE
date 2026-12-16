const express = require('express');
const request = require('supertest');
const pool = require('../db');
const propertiesRouter = require('./properties');

// fake the database so tests run without mysql
jest.mock('../db', () => ({ query: jest.fn() }));

const app = express();
app.use('/api/properties', propertiesRouter);

const listing = { id: 1, listingId: '123', city: 'Irvine', price: 500000 };

beforeEach(() => {
  pool.query.mockReset();
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

describe('GET /api/properties', () => {
  // first query returns rows, second returns the count
  function mockList(rows, total) {
    pool.query.mockResolvedValueOnce([rows]).mockResolvedValueOnce([[{ total }]]);
  }

  test('returns results with defaults', async () => {
    mockList([listing], 1);
    const res = await request(app).get('/api/properties');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ total: 1, limit: 20, offset: 0, results: [listing] });
    expect(pool.query.mock.calls[0][1]).toEqual([20, 0]);
  });

  test('uses limit and offset for pagination', async () => {
    mockList([], 50);
    const res = await request(app).get('/api/properties?limit=10&offset=30');
    expect(res.body.limit).toBe(10);
    expect(res.body.offset).toBe(30);
    expect(pool.query.mock.calls[0][1]).toEqual([10, 30]);
  });

  test.each([
    ['city', 'Irvine', 'L_City = ?', 'Irvine'],
    ['zipcode', '92618', 'L_Zip = ?', '92618'],
    ['minPrice', '100000', 'L_SystemPrice >= ?', 100000],
    ['maxPrice', '900000', 'L_SystemPrice <= ?', 900000],
    ['beds', '3', 'L_Keyword2 >= ?', 3],
    ['baths', '2.5', 'LM_Dec_3 >= ?', 2.5],
  ])('filters by %s', async (name, value, condition, param) => {
    mockList([listing], 1);
    const res = await request(app).get(`/api/properties?${name}=${value}`);
    expect(res.status).toBe(200);
    const [sql, params] = pool.query.mock.calls[0];
    expect(sql).toContain(`WHERE ${condition}`);
    expect(params).toEqual([param, 20, 0]);
  });

  test('combines filters with AND', async () => {
    mockList([], 0);
    await request(app).get('/api/properties?city=Irvine&beds=2');
    expect(pool.query.mock.calls[0][0]).toContain('WHERE L_City = ? AND L_Keyword2 >= ?');
  });

  test('sorts by a whitelisted column', async () => {
    mockList([], 0);
    await request(app).get('/api/properties?sortBy=L_SystemPrice&sortOrder=desc');
    expect(pool.query.mock.calls[0][0]).toContain('ORDER BY L_SystemPrice DESC, id');
  });

  test.each([
    ['unknown parameter', 'foo=1'],
    ['repeated parameter', 'city=A&city=B'],
    ['bad sortBy', 'sortBy=password'],
    ['bad sortOrder', 'sortOrder=up'],
    ['limit too high', 'limit=500'],
    ['limit not a number', 'limit=abc'],
    ['negative offset', 'offset=-1'],
    ['empty city', 'city=%20'],
    ['bad zipcode', 'zipcode=123'],
    ['bad minPrice', 'minPrice=cheap'],
    ['bad maxPrice', 'maxPrice=-5'],
    ['minPrice above maxPrice', 'minPrice=10&maxPrice=5'],
    ['bad beds', 'beds=2.5'],
    ['bad baths', 'baths=two'],
  ])('returns 400 for %s', async (_, query) => {
    const res = await request(app).get(`/api/properties?${query}`);
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
    expect(pool.query).not.toHaveBeenCalled();
  });

  test('returns 500 when the database fails', async () => {
    pool.query.mockRejectedValueOnce(new Error('down'));
    const res = await request(app).get('/api/properties');
    expect(res.status).toBe(500);
    expect(res.body.error).toBe('Failed to fetch properties');
  });
});

describe('GET /api/properties/:id', () => {
  test('returns the property', async () => {
    pool.query.mockResolvedValueOnce([[{ L_ListingID: '123' }]]);
    const res = await request(app).get('/api/properties/123');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ L_ListingID: '123' });
  });

  test('returns 404 when not found', async () => {
    pool.query.mockResolvedValueOnce([[]]);
    const res = await request(app).get('/api/properties/999');
    expect(res.status).toBe(404);
  });

  test('returns 400 for an invalid id', async () => {
    const res = await request(app).get('/api/properties/abc');
    expect(res.status).toBe(400);
    expect(pool.query).not.toHaveBeenCalled();
  });

  test('returns 500 when the database fails', async () => {
    pool.query.mockRejectedValueOnce(new Error('down'));
    const res = await request(app).get('/api/properties/123');
    expect(res.status).toBe(500);
  });
});

describe('GET /api/properties/:id/openhouses', () => {
  const openHouse = { id: 7, listingId: '123', date: '2026-01-10', startTime: '10:00', endTime: '12:00' };

  test('returns open houses', async () => {
    pool.query.mockResolvedValueOnce([[{ 1: 1 }]]).mockResolvedValueOnce([[openHouse]]);
    const res = await request(app).get('/api/properties/123/openhouses');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([openHouse]);
  });

  test('returns an empty list when there are none', async () => {
    pool.query.mockResolvedValueOnce([[{ 1: 1 }]]).mockResolvedValueOnce([[]]);
    const res = await request(app).get('/api/properties/123/openhouses');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  test('returns 404 for an unknown property', async () => {
    pool.query.mockResolvedValueOnce([[]]);
    const res = await request(app).get('/api/properties/999/openhouses');
    expect(res.status).toBe(404);
  });

  test('returns 400 for an invalid id', async () => {
    const res = await request(app).get('/api/properties/abc/openhouses');
    expect(res.status).toBe(400);
  });

  test('returns 500 when the database fails', async () => {
    pool.query.mockRejectedValueOnce(new Error('down'));
    const res = await request(app).get('/api/properties/123/openhouses');
    expect(res.status).toBe(500);
  });
});
