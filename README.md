# Sweety – Blood Glucose Tracker

Sweety is a private, full-stack tracker for recording and reviewing blood glucose readings. Each account has its own readings, with daily and monthly summaries designed for personal tracking only—not diagnosis or treatment.

**Features**
- Register, log in, restore a session, and log out.
- Add, edit, and delete readings across four daily time slots.
- Validate readings, prevent duplicate slots, and enforce the server's 40–600 mg/dl range.
- Browse reading history with pagination and filter reports by selected date.
- View daily, month-to-date, and previous-month summaries.
- Compare readings by slot in the monthly line chart.
- Run the PostgreSQL database using Docker Compose; run server and frontend tests.

## Tech stack

| Area | Technologies |
| --- | --- |
| Frontend | React 18, Vite, Tailwind CSS, React Router, Axios, Recharts |
| Frontend tests | Vitest, React Testing Library, jest-dom, user-event, jsdom |
| Backend | Node.js, Express, Zod, JWT, bcrypt |
| Database | PostgreSQL 16, Prisma |
| Backend tests | Jest, Supertest |
| Local database | Docker Compose |

## Project structure

```text
.
├── client/
│   ├── src/
│   │   ├── components/       # Layout, reading form, chart, confirmation dialog
│   │   ├── context/          # Authentication context
│   │   ├── pages/            # Login, register, dashboard, readings, reports
│   │   ├── services/         # Axios API client
│   │   └── utils/            # Dates, slots, reading validation
│   ├── tests/                # Vitest and Testing Library tests
│   └── .env.example
├── docker/
│   └── init-test-db.sql
├── docs/
│   ├── screenshots/
│   ├── DEMO_SCRIPT.md
│   └── SUBMISSION_EMAIL.md
├── server/
│   ├── prisma/               # Schema, migration, seed script
│   ├── src/                  # Routes, controllers, services, validators
│   ├── tests/                # Jest and Supertest suites
│   └── .env.example
└── docker-compose.yml
```

## Prerequisites

- Node.js 18 or newer and npm.
- Docker with the Compose plugin, or a local PostgreSQL 16 server.

## Quick start

Clone the repository and start PostgreSQL:

```sh
git clone https://github.com/Bunty5600/sweety-Blood-Glucose-Tracker.git
cd sweety-Blood-Glucose-Tracker
docker compose up -d
```

In a first terminal, configure and start the API:

```sh
cd server
npm install
cp .env.example .env
npx prisma generate
npx prisma migrate deploy
npm run seed
npm run dev
```

In a second terminal, configure and start the frontend:

```sh
cd client
npm install
cp .env.example .env
npm run dev
```

The app is at <http://localhost:5173>. The API is at <http://localhost:5000> and its health check is <http://localhost:5000/api/health>.

On PowerShell, replace `cp` with `Copy-Item .env.example .env`.

## Database setup

### Docker

`docker compose up -d` starts PostgreSQL 16 on host port `5433`, creates the `sweety` development database, and creates `sweety_test` for server tests on first initialization. The Compose volume preserves data between restarts.

To completely reset the Docker databases (this permanently deletes local database data):

```sh
docker compose down -v
docker compose up -d
```

Then from `server/`, run `npx prisma migrate deploy` and `npm run seed` again.

### Local PostgreSQL

Create a PostgreSQL role and databases (replace the password with a local development password):

```sql
CREATE USER sweety WITH PASSWORD 'replace_with_local_password';
CREATE DATABASE sweety OWNER sweety;
CREATE DATABASE sweety_test OWNER sweety;
```

Set `DATABASE_URL` and `TEST_DATABASE_URL` in `server/.env` to the connection URLs for those databases, then run `npx prisma migrate deploy` in `server/`. The server test command applies migrations to the test database before Jest starts. To reset either database locally, drop and recreate only that database, then apply migrations again; reseed `sweety` with `npm run seed` if resetting development data.

## Environment variables

Copy each `.env.example` to `.env`. Never commit `.env` files.

| File | Variable | Purpose | Example |
| --- | --- | --- | --- |
| `server/.env` | `DATABASE_URL` | Development PostgreSQL connection | `postgresql://sweety:sweety_pass@localhost:5433/sweety` |
| `server/.env` | `TEST_DATABASE_URL` | PostgreSQL connection used by Jest | `postgresql://sweety:sweety_pass@localhost:5433/sweety_test` |
| `server/.env` | `JWT_SECRET` | Secret used to sign API tokens; replace the example | `replace_with_a_random_64_character_hex_string` |
| `server/.env` | `JWT_EXPIRES_IN` | Token lifetime | `7d` |
| `server/.env` | `PORT` | API listening port | `5000` |
| `server/.env` | `CLIENT_ORIGIN` | CORS origin allowed by the API | `http://localhost:5173` |
| `client/.env` | `VITE_API_URL` | API base URL used by the browser app | `http://localhost:5000/api` |

The Docker Compose database credentials are local-development defaults. Do not reuse them outside a local development environment.

## Running tests

Run backend tests from `server/`:

```sh
npm test
```

The `pretest` script runs `scripts/migrate-test-db.js` against `TEST_DATABASE_URL` before Jest. Docker creates `sweety_test` using `docker/init-test-db.sql` when the database volume is first initialized. If using an existing PostgreSQL volume, create that database manually if needed.

Run client tests from `client/`:

```sh
npm test
```

Build the client for production with `npm run build` in `client/`.

## Demo account

The seed script creates **demo@sweety.app** with password **Demo@1234** and deterministic dummy readings for recent days. Run `npm run seed` in `server/` after migrations. The script resets this demo account's readings each time it runs; use dummy data only.

## API reference

All reading and report endpoints require `Authorization: Bearer <token>`. Auth routes for register and login are public.

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | No | Create an account and return a token |
| `POST` | `/api/auth/login` | No | Log in and return a token |
| `GET` | `/api/auth/me` | Yes | Return the current user |
| `POST` | `/api/readings` | Yes | Create a reading |
| `GET` | `/api/readings?page=1&limit=20` | Yes | List readings; supports `from` and `to` date filters |
| `GET` | `/api/readings/:id` | Yes | Fetch one reading |
| `PUT` | `/api/readings/:id` | Yes | Replace a reading's date, slot, and value |
| `DELETE` | `/api/readings/:id` | Yes | Delete a reading |
| `GET` | `/api/reports/daily?date=YYYY-MM-DD` | Yes | Report for the selected date |
| `GET` | `/api/reports/month-to-date?date=YYYY-MM-DD` | Yes | Report from the first of the month through the selected date |
| `GET` | `/api/reports/monthly?date=YYYY-MM-DD` | Yes | Report for the month before the selected date's month |

Create reading request:

```json
{
  "date": "2026-10-15",
  "slot": "AFTER_LUNCH",
  "value": 120
}
```

Successful creation returns HTTP `201`:

```json
{
  "reading": {
    "id": "reading-uuid",
    "date": "2026-10-15",
    "slot": "AFTER_LUNCH",
    "slotLabel": "After lunch",
    "value": 120,
    "createdAt": "2026-10-15T12:00:00.000Z",
    "updatedAt": "2026-10-15T12:00:00.000Z"
  }
}
```

Daily report request: `GET /api/reports/daily?date=2026-10-15`

```json
{
  "type": "daily",
  "range": { "start": "2026-10-15", "end": "2026-10-15" },
  "highest": 140,
  "lowest": 100,
  "average": 120,
  "count": 2,
  "readings": [
    {
      "id": "reading-uuid-1",
      "date": "2026-10-15",
      "slot": "MORNING",
      "slotLabel": "Morning (fasting)",
      "value": 100,
      "createdAt": "2026-10-15T07:00:00.000Z",
      "updatedAt": "2026-10-15T07:00:00.000Z"
    },
    {
      "id": "reading-uuid-2",
      "date": "2026-10-15",
      "slot": "AFTER_LUNCH",
      "slotLabel": "After lunch",
      "value": 140,
      "createdAt": "2026-10-15T13:00:00.000Z",
      "updatedAt": "2026-10-15T13:00:00.000Z"
    }
  ]
}
```

API errors use the shape `{ "error": "message" }`.

## Validation rules

| Condition | Exact message | HTTP status |
| --- | --- | --- |
| Empty reading value | `Please enter a glucose value.` | 400 |
| Value is not a whole number or is outside 40–600 | `Value must be between 40 and 600 mg/dl.` | 400 |
| Missing or invalid date | `Please select a valid date.` | 400 |
| Missing or invalid time slot | `Please select a valid time slot.` | 400 |
| Date is after UTC today | `Date cannot be in the future.` | 400 |
| Duplicate slot for that user and date | `You already have a/an <slot> reading for this date.` | 409 |
| More than four readings on a date | `You can add only 4 readings per day.` | 400 |
| Invalid pagination values | `Invalid pagination values.` | 400 |
| Reading does not exist or belongs to another user | `Reading not found.` | 404 |
| Duplicate registration email | `An account with this email already exists.` | 409 |
| Invalid login credentials | `Invalid email or password.` | 401 |

Glucose values are inclusive whole numbers from 40 through 600 mg/dl. Valid slots are `MORNING`, `AFTER_BREAKFAST`, `AFTER_LUNCH`, and `AFTER_DINNER`.

## Reports explained

For a selected date of 15 Oct 2026:

- **Daily** covers 15 Oct 2026 only.
- **Month-to-date** covers 1 Oct 2026 through 15 Oct 2026.
- **Previous month** covers 1 Sep 2026 through 30 Sep 2026.

The average is rounded to one decimal place by the API. Empty reports return null statistics and a zero count; the app displays a friendly empty state instead of null values.

## Screenshots and demo video

Screenshots belong in [`docs/screenshots/`](docs/screenshots/). Capture these seven views manually if generated screenshots are not present:

1. Login page — [`01-login.png`](docs/screenshots/01-login.png)
2. Dashboard — [`02-dashboard.png`](docs/screenshots/02-dashboard.png)
3. Readings list — [`03-readings.png`](docs/screenshots/03-readings.png)
4. Readings page with duplicate-slot validation — [`04-reading-validation.png`](docs/screenshots/04-reading-validation.png)
5. Daily report — [`05-daily-report.png`](docs/screenshots/05-daily-report.png)
6. Month-to-date report with chart — [`06-month-to-date-chart.png`](docs/screenshots/06-month-to-date-chart.png)
7. Previous-month report — [`07-previous-month.png`](docs/screenshots/07-previous-month.png)

Demo video: [Replace with the recorded demo video link](https://example.com/replace-with-demo-video).

## Notes

### Assumptions

- Dates are plain `YYYY-MM-DD` values without timezone conversion. “Today” is UTC on both client and server, so users ahead of UTC just after local midnight cannot log the new local day until UTC midnight.
- Reports accept `?date=`; the previous-month report means the calendar month before the selected date's month.
- A reading ID owned by another user returns 404.
- Empty reports return null statistics; the interface shows an empty state.
- Editing replaces the date, slot, and value together.
- The four-per-day rule is checked after duplicate-slot validation. Four distinct slots normally trigger the duplicate check first for any additional slot, but the daily limit remains as a safety rule.
- JWTs are stored in localStorage for this simple assessment app.

### What I would improve with more time

Use HTTP-only cookies or refresh tokens, add auth-route rate limiting, support per-user time zones, cache reports with Redis, add background reminders with BullMQ, introduce a doctor role, add Playwright end-to-end coverage, configure GitHub Actions CI, and add pagination controls to the chart-data view.

## Disclaimer

This project and its seeded readings are for demonstration and tracking only. Sweety does not provide medical advice, diagnosis, or treatment.
