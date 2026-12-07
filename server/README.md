# Sweety Server

## Setup

From the repository root, start PostgreSQL:

```powershell
docker compose up -d
```

In `server/`, install dependencies and create the local environment file:

```powershell
npm install
Copy-Item .env.example .env
npx prisma generate
npm run prisma:migrate -- --name init
```

## Environment variables

- `DATABASE_URL`: PostgreSQL connection URL for development.
- `TEST_DATABASE_URL`: PostgreSQL connection URL used by tests.
- `JWT_SECRET`: random 64-character hexadecimal signing secret.
- `JWT_EXPIRES_IN`: token lifetime, for example `7d`.
- `PORT`: API port, default `5000`.
- `CLIENT_ORIGIN`: allowed browser origin, default `http://localhost:5173`.

## Run and test

```powershell
npm run dev
npm test
```

`npm test` applies migrations to `TEST_DATABASE_URL` before running Jest.

## Reading and report API

Authenticated reading endpoints are mounted at `/api/readings`:

- `POST /api/readings`, `GET /api/readings`, `GET /api/readings/:id`
- `PUT /api/readings/:id`, `DELETE /api/readings/:id`

Authenticated reports are available at `/api/reports/daily`,
`/api/reports/month-to-date`, and `/api/reports/monthly`. Each accepts an
optional `date=YYYY-MM-DD` query parameter.

## Demo data

Run `npm run seed` after applying the development migration to create or reset
`demo@sweety.app` (`Demo@1234`) and seed 45 days of repeatable readings ending
yesterday. A fifth reading on a day where all four slots are filled normally
fails the duplicate-slot check first; the separate daily-limit validation is
also tested directly at the service layer.
