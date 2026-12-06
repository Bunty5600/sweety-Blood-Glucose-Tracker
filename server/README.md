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
