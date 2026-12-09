# IBM Catalogue REST API — Specification (Single Source of Truth)

## 1. Overview & Architecture
- **Type**: Read-only REST API backend (no frontend).
- **Tech Stack**: Node.js LTS (v20.x), JavaScript (CommonJS), Express.js, Local MySQL (`mysql2/promise`).
- **Prohibited**: MongoDB, Mongoose, Prisma, Sequelize.
- **Primary Endpoint**: `GET /api/v1/catalog`

## 2. Data Source & Database Schema
- **Source Workbook**: `data/catalog.xlsx` (copied from supplied Excel workbook without modifying the original).
- **Excel Sheets**:
  - `IBM Courses (I)`: 309 records
  - `Guided Projects`: 446 records
  - **Total**: 755 records
- **MySQL Database**: `ibm_catalogue`
- **Tables**:
  - `courses`
  - `guided_projects`
- **Data Integrity**:
  - Preserve source data and `null` values; trim surrounding whitespace on string fields.
  - Duplicate source codes exist in the workbook. Provisionally use `UNIQUE(code, name)` in each table after validation.
  - Excel import must be repeatable (idempotent) without creating duplicate rows.
  - All SQL queries must be parameterized.

## 3. Response Models & Field Mapping
### Course (`courses`)
- `type` (`"course"`)
- `name`
- `code`
- `effort`
- `level`
- `topic`
- `premium`
- `finalExam`
- `comments`
- `featured_for_smash` (Boolean, provisionally `false` by default; `ML0104EN` is `true` based on manager sample; maintained via a separate configurable featured list)

### Lab / Guided Project (`guided_projects`)
- `type` (`"lab"`)
- `name`
- `code`
- `difficulty`
- `skills`
- `featured_for_smash` (Boolean, provisionally `false` by default; maintained via a separate configurable featured list)

## 4. Query Parameters & Filtering (`GET /api/v1/catalog`)
- **Supported Query Parameters**:
  - `type`: defaults to `all` (allowed: `all`, `course`, `lab`)
  - `search`: case-insensitive match across names, codes, topics, skills, and difficulty
  - `level`: mapped to `level` (courses) and `difficulty` (labs)
  - `topic`: mapped to `topic` (courses) and `skills` (labs)
  - `premium`: applies only to courses; reject requests combining `premium` with `type=lab` (`400 Bad Request`)
  - `featured_for_smash`: Boolean filter (`true` / `false`)
  - `page`: defaults to `1`
  - `limit`: defaults to `20`, max `100`
- **Ordering & Pagination**:
  - Apply all filtering before counting `totalRecords` and applying stable pagination.

## 5. Response Format & Status Codes
### Success Response (`200 OK`)
```json
{
  "success": true,
  "message": "Catalogue data fetched successfully",
  "data": [],
  "pagination": {
    "page": 1,
    "limit": 20,
    "totalRecords": 0,
    "totalPages": 0
  }
}
```
### HTTP Status Codes
- `200`: Success
- `400`: Bad Request (strict query/parameter validation failures)
- `401`: Unauthorized (missing or invalid Bearer API key)
- `404`: Not Found (unknown routes)
- `429`: Too Many Requests (rate limit exceeded)
- `500`: Internal Server Error (safe error response without leaking internals)

## 6. Security, Logging & Operations
- **Authentication**: Bearer API key (`Authorization: Bearer <API_ACCESS_KEY>`).
- **Security Headers**: `helmet`.
- **Rate Limiting**: `express-rate-limit` configured via `RATE_LIMIT_WINDOW_MS` and `RATE_LIMIT_MAX`.
- **Logging**: `morgan` with safe logging (never log `Authorization` headers, API keys, DB passwords, or `.env` contents).
- **Deliverables**: Postman collection, automated tests (`supertest`), `README.md`, and Git repository.

## 7. Pending Manager Approval
The following provisional decisions require manager sign-off:
1. **MySQL Substitution**: Using local MySQL with `mysql2/promise` instead of MongoDB/Mongoose/Prisma/Sequelize.
2. **Duplicate-Code Handling**: Using `UNIQUE(code, name)` per table to accommodate duplicate source `code` values.
3. **Featured Mapping**: Defaulting `featured_for_smash` to `false` with `ML0104EN` set to `true` per manager sample, backed by a separate configurable featured list.
