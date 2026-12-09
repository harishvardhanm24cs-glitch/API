# IBM Catalogue REST API

Read-only REST API backend for querying IBM Courses (`IBM Courses (I)`) and Guided Projects (`Guided Projects`) backed by local MySQL.

## Technology Stack
- **Runtime**: Node.js LTS (v20.x), JavaScript (CommonJS)
- **Framework**: Express.js
- **Database**: Local MySQL (`mysql2/promise`) — no MongoDB, Mongoose, Prisma, or Sequelize
- **Security & Validation**: `helmet`, `express-rate-limit`, `morgan`, Bearer API key auth (`crypto.timingSafeEqual`), strict query validation
- **Import & Testing**: `exceljs`, `node:test`, `supertest`

## Project Governance & Pending Approvals
- **MySQL Substitution**: Local MySQL replaces MongoDB as requested by the developer, pending manager approval.
- **Duplicate-Code Handling**: Source workbook contains duplicate `code` values; tables provisionally use `UNIQUE(code, name)` pending manager approval.
- **`featured_for_smash` Mapping**: Provisionally `false` by default with `ML0104EN` set to `true` per manager sample, configurable via [featured-smash.json](featured-smash.json), pending manager confirmation.
- **Read-Only Runtime Account**: The API runtime uses a read-only MySQL account (`catalog_reader`).
- **Deployment**: Target deployment environment will be supplied by the API owner.

## MySQL Setup
1. Ensure local MySQL Server (`MySQL80`) is running.
2. Create least-privilege accounts using [database/users.sql](database/users.sql) (replace `<READER_PASSWORD>` and `<IMPORTER_PASSWORD>` placeholders; never commit real passwords):
   - `catalog_reader`: `SELECT` only on `ibm_catalogue.courses` and `ibm_catalogue.guided_projects`.
   - `catalog_importer`: `SELECT, INSERT, UPDATE` on `ibm_catalogue.courses` and `ibm_catalogue.guided_projects`.

## Environment Variables
Copy `.env.example` to `.env` and configure values:
- `PORT` (default `3000`)
- `NODE_ENV` (`development` / `production`)
- `DB_HOST`, `DB_PORT`, `DB_NAME` (`ibm_catalogue`)
- `DB_USER`, `DB_PASSWORD` (runtime read-only account)
- `IMPORT_DB_USER`, `IMPORT_DB_PASSWORD` (importer account)
- `API_ACCESS_KEY` (generated Bearer token)
- `RATE_LIMIT_WINDOW_MS` (default `900000`)
- `RATE_LIMIT_MAX` (default `100`)

## Setup, Import & Startup Commands
1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Generate API Key** (populates `API_ACCESS_KEY` in `.env` without overwriting an existing valid key):
   ```bash
   npm run generate:key
   ```
3. **Initialize Database Schema**:
   ```bash
   npm run db:init
   ```
4. **Import Excel Data** (place workbook at `data/catalog.xlsx`; repeatable/idempotent):
   ```bash
   npm run import:data
   ```
5. **Verify Database Counts** (`309` courses, `446` labs, `755` total; `premium`: `194` true, `115` false):
   ```bash
   npm run db:verify
   ```
6. **Start the Server**:
   ```bash
   npm start
   # or for development watch mode:
   npm run dev
   ```

## API Reference

### Health Check
- `GET /health` (unauthenticated) → `200 OK`

### Catalogue Endpoint
- `GET /api/v1/catalog`
- **Header**: `Authorization: Bearer <API_ACCESS_KEY>`

#### Query Parameters
| Parameter | Default | Description |
|---|---|---|
| `type` | `all` | `all`, `course`, or `lab` |
| `search` | — | Case-insensitive literal search across `name`, `code`, `topic`, `skills`, `difficulty` |
| `level` | — | Matches `level` (courses) and `difficulty` (labs) |
| `topic` | — | Matches `topic` (courses) and `skills` (labs) |
| `premium` | — | `true` or `false` (courses only; rejected with `400` when `type=lab`) |
| `featured_for_smash` | — | `true` or `false` |
| `page` | `1` | Positive integer (`>= 1`) |
| `limit` | `20` | Positive integer (`1` to `100`) |

#### Sample Success Response (`200 OK`)
```json
{
  "success": true,
  "message": "Catalogue data fetched successfully",
  "data": [
    {
      "type": "course",
      "name": "Introduction to Machine Learning",
      "code": "ML0104EN",
      "effort": "3 hours",
      "level": "Beginner",
      "topic": "Machine Learning",
      "premium": true,
      "finalExam": "No",
      "comments": null,
      "featured_for_smash": true
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "totalRecords": 755,
    "totalPages": 38
  }
}
```

#### Error Codes
- `400 Bad Request`: Invalid or unsupported query parameters.
- `401 Unauthorized`: Missing, malformed, or invalid Bearer API key.
- `404 Not Found`: Unknown route or unsupported write method.
- `429 Too Many Requests`: Rate limit exceeded.
- `500 Internal Server Error`: Sanitized server error.

## Postman Usage
Import [IBM_Catalogue_API.postman_collection.json](postman/IBM_Catalogue_API.postman_collection.json) and set collection variables:
- `baseUrl`: e.g. `http://localhost:3000`
- `apiKey`: your `API_ACCESS_KEY` value

## Testing
```bash
npm test
```
Runs `node --test tests` with `supertest` covering security, validation, rate limiting, SQL injection resistance, and live MySQL integration (live DB tests skip automatically if MySQL is unreachable).

## HTTPS Deployment Guidance
- Terminate TLS/HTTPS at a reverse proxy (e.g., Nginx, Caddy, or cloud load balancer) in front of Node.js (`PORT=3000`), forwarding `X-Forwarded-*` headers if `trust proxy` is enabled.
- Set `NODE_ENV=production`, enforce HTTPS-only traffic, store `.env` secrets in the host's secret manager, and keep `catalog_reader` read-only.
