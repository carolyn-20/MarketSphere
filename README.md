# MarketSphere
**Multi-Vendor Commerce, Inventory & Order Platform** — Orion Project 04

A local-first, educational marketplace implementation aligned to the supplied 15-assessment brief. It includes a Next.js storefront, Express/TypeScript business API, PostgreSQL/Prisma data model, Redis/BullMQ worker, FastAPI pricing/recommendation/feed service, Docker Compose, tests, OpenAPI, Postman, GitHub workflow, diagrams, runbooks, incident exercises, and evidence templates.

## Run locally — no paid trial or cloud account required

Prerequisites: Docker Desktop with Compose enabled.

1. Copy `.env.example` to `.env` (the defaults are for local development only).
2. Run `docker compose up --build`.
3. Open:
   - Storefront: http://localhost:3000
   - API health: http://localhost:4000/health
   - API docs: http://localhost:4000/docs (OpenAPI file is also in `apps/api/openapi.yaml`)
   - Python engine: http://localhost:8000/docs
4. Seed demo accounts are created automatically.

Demo credentials (local synthetic data only):
| Role | Email | Password |
|---|---|---|
| Marketplace admin | admin@marketsphere.local | MarketSphere123! |
| Seller | seller@marketsphere.local | MarketSphere123! |
| Warehouse operator | warehouse@marketsphere.local | MarketSphere123! |
| Support agent | support@marketsphere.local | MarketSphere123! |
| Customer | customer@marketsphere.local | MarketSphere123! |

Change all credentials and secrets before exposing any environment beyond your own machine.

## Useful commands

```bash
docker compose up --build
docker compose down
docker compose down -v          # deletes local PostgreSQL and Redis data

# API tests (inside API container)
docker compose exec api npm test

# Python engine tests
docker compose exec engine pytest -q

# Web tests
docker compose exec web npm test
```

## Implemented scope

- Customer product discovery, search/category filters, product detail, cart, checkout, order list/status, and return request.
- Seller catalog creation/editing and seller-scoped product access.
- Admin summary and role-protected operational endpoints.
- Warehouse stock adjustment with an idempotent stock-movement ledger.
- PostgreSQL models for users/roles, seller onboarding, products, SKUs, warehouses, stock, reservations, carts, orders, payments, promotions, reviews, returns, settlements, shipments, webhook events, audit events, and idempotency.
- Transactional inventory reservation and concurrency guard for checkout.
- Reservation expiry/release worker with retry-safe state transitions.
- Signed webhook verification and event deduplication.
- FastAPI deterministic pricing, catalog feed normalization, and explainable recommendation fallback.
- Basic tests, CI workflow, Docker health checks, persistent volumes, docs and assessment evidence templates.

## Run tests and capture real evidence

Do not submit invented screenshots or test results. Run the commands above and place genuine terminal output/screenshots in `evidence/`. The test files are starter coverage for important flows; extend them for the full assessment matrix described in `docs/assessment-map.md`.

## Honest deployment boundary

The project is runnable locally without a paid trial. No public cloud account, domain, HTTPS certificate, CDN, managed database, backup destination, external payment/shipping/email provider, or object-storage account is provisioned by this ZIP. Payment and shipping use local sandbox adapters; outbound email and object storage are adapter interfaces with local development implementations. Real provider credentials and provider-specific contract tests must be added before a real deployment. A public live URL and cloud backup/restore evidence cannot be truthfully supplied without your chosen hosting account and domain. See `docs/known-limitations.md`.

## Repository map

- `apps/web` — Next.js customer/seller/admin interface
- `apps/api` — Express REST API, Prisma schema, worker, tests, OpenAPI
- `services/engine` — FastAPI pricing, feed and recommendation service
- `docs` — architecture, ER model, data flow, security, runbook, incidents, decisions, assessment map
- `postman` — importable collection
- `.github/workflows` — CI checks
- `evidence` — templates for actual test/deployment/demo evidence

## Important

This is an educational implementation, not a certification of payment, privacy, legal, financial, or regulatory compliance. Use synthetic data and sandbox services only. Read the supplied project brief and `docs/assessment-map.md`; the live technical review requires you to explain and modify the code yourself.
