# Pulse

A small feedback collection app. Users submit short text entries; the
dashboard shows recent entries, the most-frequent opening phrases, an
hourly trend chart, and 7-day daily totals. Each entry can be put in a
category; the Categories tab charts the latest 50 entries by category.

## Stack

- **Backend** — Node.js 20+ with Express, no database (in-memory store).
- **Frontend** — React 18 + Vite.

## Prerequisites

- Node.js 20 or newer
- npm 9 or newer

Check with:

```bash
node --version
npm --version
```

## Run it locally

Clone the repo, then from the project root:

```bash
# install dependencies for the workspace, the backend, and the frontend
npm install
npm --prefix backend install
npm --prefix frontend install
```

Start both processes together:

```bash
npm run dev
```

This runs the backend on **http://localhost:3001** and the frontend on
**http://localhost:5173**. Open the frontend URL in a browser.

Or run them separately in two terminals:

```bash
# terminal 1 — backend
npm --prefix backend start

# terminal 2 — frontend
npm --prefix frontend run dev
```

The Vite dev server proxies `/api/*` to the backend, so the frontend can
talk to it without CORS configuration.

## API

All endpoints are JSON.

| Method | Path                | Body / params                    | Response                             |
|--------|---------------------|----------------------------------|--------------------------------------|
| POST   | `/api/feedback`     | `{ "content": "string" }`        | `{ id, sentiment, total }`           |
| GET    | `/api/feedback`     | —                                | `{ entries: [...], total }`          |
| PATCH  | `/api/feedback/:id` | `{ "categoryId": "id" or null }` | `{ id, categoryId }`                 |
| GET    | `/api/categories`   | —                                | `{ categories, uncategorized, total }` |
| POST   | `/api/categories`   | `{ "name": "string" }`           | `{ id, name, count }`                |
| GET    | `/api/stats`        | —                                | `{ topPhrases, trend, daily }`       |
| GET    | `/api/health`       | —                                | `{ uptime, memory, feedbackTotal }`  |
| POST   | `/api/health/gc`    | —                                | `{ ok, ranGc }` (requires --expose-gc) |

Limits:

- `content` must be a non-empty string ≤ 200 KB.
- Per-IP rate limit on the backend (configured in `backend/server.js`).

Example:

```bash
curl -X POST http://localhost:3001/api/feedback \
  -H 'content-type: application/json' \
  -d '{"content":"the dashboard looks great today"}'
```

## Project layout

```
backend/
  server.js               # Express entrypoint
  src/
    routes/               # feedback, categories, stats, health
    middleware/           # request logger, rate limiter
    store/                # ring buffer, categories, analytics
    utils/                # sentiment scorer, content digest

frontend/
  src/
    App.jsx
    components/           # forms, lists, charts and panels
    main.jsx
    styles.css

scripts/
  loadtest.js             # send synthetic feedback to the backend

package.json              # workspace-level `npm run dev`
```

## Tests

```bash
npm --prefix backend test
```

## Load testing

The backend is single-process and in-memory. To exercise it:

```bash
node scripts/loadtest.js --rps=30 --size=20000 --duration=60
```

Flags:

- `--rps`       requests per second (default 20)
- `--size`      bytes per request body (default 20000)
- `--duration`  seconds (default 300)

The script prints periodic samples of `/api/health` so you can watch the
server respond to load.

## Notes

- The backend is started with `--expose-gc` so `POST /api/health/gc` can
  trigger a manual collection (useful when comparing memory snapshots).
- All persistence is in-memory; restarting the backend clears state.
- The frontend polls `/api/feedback`, `/api/stats`, and `/api/health`
  every 3 seconds.
