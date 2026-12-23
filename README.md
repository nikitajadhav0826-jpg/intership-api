# Internship board API

REST API for the Tarang internship board (fictional EdVyro practice project). Built with **Node.js, Express 5 and SQLite** (Node's built-in `node:sqlite`), with a predictable JSON envelope, validation on every input and pagination.

## Live demo
- URL: https://intership-api.onrender.com/api/internships
- Note: free hosting. The first request after a pause can take up to a minute.

Try these:
- Health check: https://intership-api.onrender.com/api/health
- One internship: https://intership-api.onrender.com/api/internships/INT-101
- Remote only, 5 per page: https://intership-api.onrender.com/api/internships?mode=Remote&pageSize=5
- Search by skill: https://intership-api.onrender.com/api/internships?q=sql
## Run it on your computer
Needs Node.js 22.13 or newer (`node --version`).
```
npm install
npm run seed          # creates data/board.db and loads 24 internships
npm start             # http://localhost:4000/api/internships
```
Node prints "ExperimentalWarning: SQLite is an experimental feature" once. That is expected.

## Tests
```
npm test
```
Result: `tests 13, pass 13, fail 0`

## Data model
Table `internships` (see `db/schema.sql`): `id` (`INT-` + 3 or more digits), `title`, `domain`, `mode`, `location`, `skills` (JSON array stored as text), `openings`, `duration_weeks`, `apply_by`, `applications_open`, `summary`, `team`, `organisation`. SQLite `CHECK` constraints repeat the main rules as a second safety net. A second table, `applications`, has a unique rule on (internship, email) and two indexes speed up domain and mode filters.

## API
Full spec: [`api_contract.md`](api_contract.md)

| Method | Path | Success | Errors |
|---|---|---|---|
| GET | `/api/health` | 200 | |
| GET | `/api/internships?q=&domain=&mode=&page=&pageSize=` | 200 list + `pagination` | 400 |
| GET | `/api/internships/:id` | 200 | 404 |
| POST | `/api/internships` | 201 + `Location` header | 400, 409 |
| PATCH | `/api/internships/:id` | 200 | 400, 404 |
| DELETE | `/api/internships/:id` | 204 | 404 |

Every success is `{ "status": "ok", "data": ... }` (lists add `pagination`). Every failure is `{ "status": "error", "error": { "code", "message", "details?" } }`.

## Example requests and real responses

**List with filter and paging**
```
GET /api/internships?domain=UI%2FUX&pageSize=2
```
```json
{ "status": "ok",
  "data": [ { "id": "INT-103", "title": "UI/UX Intern", "domain": "UI/UX", "mode": "Remote", "skills": ["Figma", "Research", "Accessibility"], "...": "..." },
            { "id": "INT-106", "title": "Accessibility Tester Intern", "...": "..." } ],
  "pagination": { "page": 1, "pageSize": 2, "total": 4, "totalPages": 2 } }
```

**Search by skill and mode** (`?q=figma&mode=Remote`) returns `INT-103` and `INT-123`.

**Create** (`POST /api/internships`)
```json
{ "id": "INT-301", "title": "Mobile Developer Intern", "domain": "Full Stack Development", "mode": "Remote",
  "location": "India", "skills": ["Flutter", "Dart"], "openings": 2, "duration_weeks": 8, "apply_by": "2027-02-15" }
```
Response: `201 Created`, header `Location: /api/internships/INT-301`, body `{ "status": "ok", "data": { ... } }`.

**Update** (`PATCH /api/internships/INT-301` with `{ "openings": 5, "applications_open": false }`): `200`, only those fields change.

**Delete** (`DELETE /api/internships/INT-301`): `204` with no body; a second delete gives `404`.

**Bad input**
```
GET /api/internships?page=0
```
```json
{ "status": "error", "error": { "code": "VALIDATION_ERROR", "message": "Some query parameters are not valid",
  "details": [ { "field": "page", "message": "A whole number, 1 or more" } ] } }
```
Broken JSON gives `400 BAD_JSON`; a duplicate id gives `409 CONFLICT`; an unknown route gives `404 NOT_FOUND`.

More ready-made requests: `requests.http` (VS Code REST Client) and `curl_examples.sh`.

## Security and quality checks
- Every query uses `?` placeholders; request values are never pasted into SQL text. A test request containing `'; DROP TABLE internships;--` found nothing and the table was unharmed.
- `%` and `_` in the search box are escaped, so they are searched as plain text.
- Unknown fields are rejected, so clients cannot set columns I did not plan for. The `id` cannot be changed.
- Body size limited to 20 KB; unexpected errors return a generic 500 with no stack trace.
- `node_modules`, the `.db` file and `.env` are in `.gitignore`.

## Decisions and limits
- SQLite keeps setup to one command; the same SQL would work on PostgreSQL with small changes.
- `skills` is stored as JSON text, which keeps the table simple. A separate skills table would make exact skill filters faster.
- Next steps: login for write endpoints, an `/applications` endpoint, and connecting the Task 2 front end to this API.
