# IBM Catalogue REST API — Final Compliance & Release Report

## 1. Environment & Verification Results
- **Node.js Runtime**: `v20.20.2` (LTS)
- **Configuration**: Standard development `.env` verified (`PORT=3000`, `NODE_ENV=development`, `DB_USER=catalog_reader`, `IMPORT_DB_USER=catalog_importer`, `RATE_LIMIT_WINDOW_MS=900000`, `RATE_LIMIT_MAX=100`).
- **Database Verification (`npm run db:verify`)**:
  - `courses`: `309` (`premium_true`: `194`, `premium_false`: `115`, `featured_courses`: `1`)
  - `guided_projects`: `446` (`featured_labs`: `0`)
  - **Total**: `755` (`0` duplicates after repeated imports)
- **Automated Tests (`npm test`)**: **13 passed**, **0 failed**, **0 skipped** (`tests/api.test.js` + `tests/integration.test.js`).
- **Live HTTP Verification (`http://localhost:3000`)**:
  - Valid API key: `200` (`totalRecords: 755`)
  - Missing API key: `401` (`"Unauthorized: valid API key required"`)
  - Invalid `level=Invalid`: `400` (`success: false`)
  - Valid `level=Beginner`: `200`
  - `type=course`: `309`, `type=lab`: `446`, featured courses: `1`, featured labs: `0`

## 2. Requirement Compliance Audit (`Catalog_API_Brief.pdf` & `SPEC.md`)
- **755 Records & Exact Response Fields**: Verified (`type`, `name`, `code`, `effort`, `level`, `topic`, `premium`, `finalExam`, `comments`, `featured_for_smash` for courses; `type`, `name`, `code`, `difficulty`, `skills`, `featured_for_smash` for labs; no internal IDs/metadata).
- **`featured_for_smash` Mapping**: `ML0104EN` verified `true`, `GPXX022OEN` verified `false`; `featured_for_smash=true` (`1`) and `featured_for_smash=false` (`754`) filtering verified.
- **Filters, Pagination & Security**: `level` restricted to `Beginner`, `Intermediate`, `Advanced`, `Expert`; `type`, `search`, `topic`, `premium`, `featured_for_smash`, `page`, `limit` (`max 100`), `helmet`, `express-rate-limit`, parameterized SQL, and sanitized error handling verified.
- **Deliverables & Exclusions**: [README.md](README.md), [SPEC.md](SPEC.md), [IBM_Catalogue_API.postman_collection.json](postman/IBM_Catalogue_API.postman_collection.json), [schema.sql](database/schema.sql), [importData.js](scripts/importData.js), [package-lock.json](package-lock.json), and [.env.example](.env.example) verified. [.gitignore](.gitignore) excludes `.env`, `.env.*`, `*.xlsx`, `*.key`, `*.pem`, and `node_modules/`.

## 3. Pending Manager Approvals & Remaining Decisions
1. **MySQL Substitution**: Local MySQL (`mysql2/promise`) replacing MongoDB.
2. **Duplicate-Code Handling**: Provisional `UNIQUE(code, name)` per table.
3. **`featured_for_smash` Mapping**: Provisional `false` default with `ML0104EN` set to `true` via `featured-smash.json`.
4. **Git & Hosting**: `git` CLI is not installed on this machine; initialize Git locally before pushing to an authorized repository. Deployment environment will be supplied by the API owner.
