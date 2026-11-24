# 15-assessment traceability map

The source brief makes all 15 assessments mandatory. This map distinguishes included implementation from evidence that still must be produced by actually running and demonstrating the system.

| # | Assessment | Included in this repository | Remaining proof / honest boundary |
|---|---|---|---|
| 01 | Storefront and seller UI | Next.js discovery/search, product details, cart, checkout, orders, seller workspace, admin view | Run responsive/accessibility checks; capture real screenshots/video |
| 02 | Commerce backend APIs | Express routes for auth, sellers, catalog, cart, checkout, orders, returns, reviews, stock, settlements listing | Extend state-transition and API tests; settlement generation workflow needs review |
| 03 | Commerce database model | Prisma schema for users, sellers, products, SKUs, warehouses, stock ledger, reservations, cart, orders, payments, returns, commissions/settlements, shipments, audit | Generate reviewed migrations for a non-demo deployment; validate ERD against migration |
| 04 | Marketplace security | JWT auth, role guards, seller resource ownership, customer order privacy, validation, Helmet, rate limit, HMAC webhooks | Add refresh/revocation, upload malware/type checks, penetration/security scan evidence |
| 05 | Python pricing/feed engine | FastAPI promotion/commission quote and deterministic feed normalization with duplicate SKU detection | Add CSV streaming/import persistence and benchmark evidence |
| 06 | FastAPI recommendation | Deterministic category/popularity recommendation with explicit fallback explanation | Add synthetic event ingestion and measured quality/performance benchmark |
| 07 | Inventory reservation | Serializable checkout transaction, guarded stock reservation, expiry worker, release and idempotent stock movements | Run a two-customer last-unit concurrency test and record DB outcome |
| 08 | Third-party integrations | Signed/deduplicated payment and shipping webhook routes; sandbox payment status; shipment record | Real email/object storage/provider adapters and contract tests require credentials; no real money/shipping |
| 09 | Docker environment | Compose for web, API, engine, PostgreSQL, Redis, worker; health checks, internal network, persistent volumes | Capture successful `docker compose up --build` and container health |
| 10 | Git collaboration | PR template, CODEOWNERS, branch protection instructions, migration review guidance | Create actual branches/PRs and configure repository protections in GitHub |
| 11 | CI/CD | GitHub Actions type/test/build workflow | Add registry publish and staging/prod deployment only after secrets/hosting are supplied |
| 12 | Commerce test suite | API and Python tests, web test scaffold, test scenarios for race/duplicate/returns/security | Expand full overselling, abandoned cart, discount abuse, partial fulfilment, refund regression suite; run and attach output |
| 13 | API documentation | OpenAPI YAML and Postman collection | Keep docs in sync as routes evolve; import and validate in Postman |
| 14 | Deployment | Docker production-style containers and deployment/runbook guidance | Actual public deployment, DNS, HTTPS, CDN, private DB, backup/restore and monitoring need a hosting account/domain |
| 15 | Incident simulation | Incident playbooks for overselling, stale stock, payment mismatch, search latency, shipping callback, duplicate refund | Reproduce each in a controlled test environment, capture logs, RCA, regression test and verification |

## Acceptance checklist for each assessment

For every row, add:
1. A meaningful Git commit or reviewed pull request.
2. A passing test for success, invalid input, authorization/boundary, and failure.
3. A short assessment README update explaining setup and design.
4. Genuine screenshot, terminal output, API request/response, log excerpt or demo recording.
5. A live explanation of one design trade-off and a small code change.

Do not claim an assessment is fully complete based only on the presence of a scaffold or source file.
