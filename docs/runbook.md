# Local operations runbook

## Start
- Copy `.env.example` to `.env`.
- `docker compose up --build`
- Wait for PostgreSQL and Redis health checks, then verify `/health`, `/ready`, engine `/health`, and storefront port 3000.

## Stop / reset
- `docker compose down` stops services and keeps volumes.
- `docker compose down -v` removes local DB and Redis data. This is destructive.

## Troubleshooting
- API cannot connect to database: check PostgreSQL health and `DATABASE_URL` in Compose.
- Prisma client missing: rebuild API (`docker compose build api worker`).
- Login fails: seed command runs on API startup; use one of the README demo accounts.
- Checkout reports out of stock: inspect `Stock.onHand`, `Stock.reserved`, and active reservations.
- Worker not releasing reservations: inspect worker logs and Redis health; confirm repeat job is scheduled.
- Web UI cannot reach API: verify `NEXT_PUBLIC_API_URL` is `http://localhost:4000` in the browser-facing environment.

## Backup / restore evidence
The local Docker volume is not a backup. For an actual backup exercise, use `pg_dump` to a protected file, verify the dump, restore into a separate empty database, and compare record counts and key invariants. Never commit backup files or production data.
