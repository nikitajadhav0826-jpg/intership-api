# Internship board: secure integration

Full stack internship board for a fictional organisation (Tarang Learning Collective). A plain HTML/CSS/JavaScript front end talks to an Express + SQLite API. People can search internships and send an application through a form that is checked in the browser **and** on the server.

## Live demo
- Site: https://intership-api.onrender.com/
- API: https://intership-api.onrender.com/api/internships
- Free hosting: the first request after a pause can take up to a minute.

## What it does
- Loads internships from the API with a loading state, an error state with **Retry** (retries with back-off on network errors and server errors), an empty state and **Load more** paging
- Search by role or skill, filter by domain and work mode (done on the server)
- Apply dialog with labels, errors next to each field, focus on the first error, a disabled Send button while sending, and clear messages for success, duplicate (409), closed role (409), too many tries (429) and network failure
- Same form rules in the browser and on the server (`shared/validate-application.js`)
- Security: rate limit, security headers, parameterised queries, safe links only, no personal data in logs

## Run it on your computer
Needs Node.js 22.13 or newer (`node --version`).
```
npm install
npm run seed          # creates data/board.db and loads 24 internships
npm start             # http://localhost:4000  (site and API)
npm test
```
Node prints "ExperimentalWarning: SQLite is an experimental feature" once. That is expected.

## Tests
`npm test` gives `tests 22, pass 22, fail 0`. Full report with the nine manual browser checks: [`test_report.md`](test_report.md).

## API
Full spec: [`api_contract.md`](api_contract.md)

| Method | Path | Success | Errors |
|---|---|---|---|
| GET | `/api/health` | 200 | |
| GET | `/api/internships?q=&domain=&mode=&page=&pageSize=` | 200 + `pagination` | 400 |
| GET | `/api/internships/:id` | 200 | 404 |
| POST | `/api/internships` | 201 | 400, 409 |
| PATCH | `/api/internships/:id` | 200 | 400, 404 |
| DELETE | `/api/internships/:id` | 204 | 404 |
| POST | `/api/internships/:id/applications` | 201 | 400, 404, 409, 429 |

Every answer uses one envelope: `{ "status": "ok", "data": ... }` or `{ "status": "error", "error": { "code", "message", "details?" } }`.

**Example application**
```
POST /api/internships/INT-101/applications
{ "name": "Riya Kulkarni", "email": "riya.k@example.com", "portfolio_url": "https://example.com/riya", "message": "I build small web apps." }
```
`201` -> `{ "status": "ok", "data": { "id": 1, "internship_id": "INT-101", "created_at": "..." } }`

Same email again (any letter case): `409 DUPLICATE_APPLICATION`. A `javascript:` link: `400 VALIDATION_ERROR` with `details: [{ "field": "portfolio_url", ... }]`. More requests: `requests-security.http`, `requests.http`.

## Security summary
Short checklist with where each item lives in the code: [`security_checklist.md`](security_checklist.md).
- Rules shared by browser and server; the server never trusts the browser
- Only `http` and `https` links; names and titles are shown with `textContent`, never `innerHTML`
- Every SQL value goes through `?`; a UNIQUE rule (email ignoring capitals) stops duplicates
- Rate limit with `Retry-After`; `trust proxy` set so the limit is per visitor on Render
- Content-Security-Policy, nosniff, no-referrer, frame blocking, no `X-Powered-By`
- Logs contain ids only; errors never show stack traces; `.env` is not in Git

## Screenshots
| Board (desktop) | Form with errors | Application sent |
|---|---|---|
| ![Board](screenshots/desktop-board.png) | ![Errors](screenshots/form-errors.png) | ![Sent](screenshots/apply-success.png) |

| Duplicate (409) | Too many tries (429) | API down + Retry | Mobile 360 px |
|---|---|---|---|
| ![Duplicate](screenshots/duplicate.png) | ![429](screenshots/rate-limited.png) | ![Down](screenshots/api-down.png) | ![Mobile](screenshots/mobile-board.png) |

## Deploy on Render
Build command `npm install`, start command `npm run seed && npm start`, environment `NODE_VERSION=22.14.0`. The app detects Render and trusts one proxy (or set `TRUST_PROXY=1`). The free disk is wiped on restart, so the seed runs each time; applications saved through the form are lost on restart.

## Decisions and limits
- One server serves both the site and the API, so there is no CORS setup.
- POST requests are never retried automatically; only reads retry.
- The rate limit lives in memory (resets on restart, not shared between servers). The domain list in the filter is typed in the HTML; a `/api/domains` endpoint would remove that copy.
- Not done: login for create/edit/delete, email verification, a persistent database on the free host.
