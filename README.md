# IDX Exchange Property Listings

A fullstack real estate listings app which enables user to browse over 48,000 California properties. Users are able to filter by city, zip code, price, beds and baths, sort the results, and open any listing to see its photos, description, map location and upcoming open houses.

![Screenshot of the listings page](docs/screenshot.png)

## Tech Stack

- Node.js 22.13.0
- MySQL 8.0 (Docker)
- Express 5.2.1
- React 19.3.1 (Create React App)
- React Router 7.18.5
- Jest 30.5.2, Supertest 7.3.2, React Testing Library 16.3.3
- Google Maps Embed API

## Architecture

React app (port 3000) → Express API (port 5000) → MySQL in Docker (port 3306)

## Local Setup

1. Install [Node.js 22](https://nodejs.org/), [Docker Desktop](https://www.docker.com/products/docker-desktop/) and [Git](https://git-scm.com/).
2. Clone the repo:
   ```bash
   git clone https://github.com/jdcitrin/IDX-Exchange-SDE.git
   cd IDX-Exchange-SDE
   ```
3. Start MySQL:
   ```bash
   docker run -d --name idx-mysql-local -e MYSQL_ROOT_PASSWORD=(insert password here) -e MYSQL_DATABASE=rets -p (insert port here):3306 mysql:8.0
   ```
4. Get `rets_property.sql` and `rets_openhouse.sql` from your team lead, then load them and the indexes. The files contain `0000-00-00` dates, so each import relaxes `sql_mode` first:
   ```bash
   (echo "SET SESSION sql_mode='NO_ENGINE_SUBSTITUTION';"; cat path/to/rets_property.sql) | docker exec -i idx-mysql-local mysql -u(insert username here) -p(insert password here) rets
   (echo "SET SESSION sql_mode='NO_ENGINE_SUBSTITUTION';"; cat path/to/rets_openhouse.sql) | docker exec -i idx-mysql-local mysql -u(insert username here) -p(insert password here) rets
   docker exec -i idx-mysql-local mysql -u(insert username here) -p(insert password here) rets < backend/sql/indexes.sql
   docker exec -i idx-mysql-local mysql -u(insert username here) -p(insert password here) rets < backend/sql/composite_indexes.sql
   ```
5. Create `backend/.env`:
   ```
   DB_HOST=(insert host here)
   DB_PORT=(insert port here)
   DB_USER=(insert username here)
   DB_PASSWORD=(insert password here)
   DB_NAME=rets
   PORT=(insert backend port here)
   ```
6. Create `frontend/.env.local` with a [Google Maps Embed API](https://console.cloud.google.com/) key:
   ```
   REACT_APP_GOOGLE_MAPS_API_KEY=(insert api key here)
   ```
7. Start the backend and frontend in two terminals:
   ```bash
   cd backend && npm install && npm run dev
   cd frontend && npm install && npm start
   ```
8. Run the tests: `npm test` in `backend/` and `frontend/`.

## API Reference

### GET /api/properties

Query parameters: `city`, `zipcode`, `minPrice`, `maxPrice`, `beds`, `baths`, `sortBy`, `sortOrder`, `limit` (1–100, default 20), `offset`.

```bash
curl "http://localhost:5000/api/properties?city=Irvine&limit=1"
```
```json
{
  "total": 585,
  "limit": 1,
  "offset": 0,
  "results": [
    { "listingId": "1142070303", "address": "142 Hedge Bloom", "city": "Irvine", "price": 999998, "beds": 3, "baths": 3, "sqft": 1390 }
  ]
}
```

Invalid input returns `400` with `{ "error": "..." }`.

### GET /api/properties/:id

```bash
curl http://localhost:5000/api/properties/1201682984
```
```json
{ "L_ListingID": "1201682984", "L_Address": "1769 Scarlett Road", "L_City": "Rancho Mission Viejo", "L_SystemPrice": 1250000 }
```

Returns `404` if not found and `400` for an invalid ID.

### GET /api/properties/:id/openhouses

```bash
curl http://localhost:5000/api/properties/1201682984/openhouses
```
```json
[{ "id": 307, "listingId": "1201682984", "date": "2026-12-14", "startTime": "13:30:00", "endTime": "16:30:00" }]
```

Returns `[]` if there are none and `404` if the listing doesn't exist.

### GET /api/health

```bash
curl http://localhost:5000/api/health
```
```json
{ "status": "ok", "database": "connected" }
```

## Database Schema

- **rets_property**: one row per listing. Key columns: `L_ListingID`, `L_Address`, `L_City`, `L_Zip`, `L_SystemPrice` (price), `L_Keyword2` (beds), `LM_Dec_3` (baths), `LM_Int2_3` (sqft), `L_Photos`.
- **rets_openhouse**: one row per open house. Key columns: `L_ListingID`, `OpenHouseDate`, `OH_StartTime`, `OH_EndTime`.
- **Relationship**: one property has many open houses, linked by `L_ListingID`.

## Known Issues

- About 100 listings have no photos.
- Photo links in older tables can expire. Get fresh tables before using.
- City search needs the full city name.
- Past open houses are still shown.

## Future Improvements

- Partial city search
- Only show upcoming open houses
- Deploy the app online
