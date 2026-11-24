# Architecture

```mermaid
flowchart LR
  Browser[Next.js UI] -->|REST / JWT| API[Express business API]
  API --> DB[(PostgreSQL)]
  API --> Redis[(Redis / BullMQ)]
  Worker[Reservation expiry worker] --> Redis
  Worker --> DB
  API --> Engine[FastAPI pricing / feed / recommendation]
  API --> Pay[Payment sandbox adapter / webhook]
  API --> Ship[Shipping sandbox adapter / webhook]
```

## Ownership boundaries
- Next.js owns presentation and client interaction state only.
- Express owns authentication, authorization, orders, catalog, inventory, payments, returns and marketplace state.
- PostgreSQL is the authoritative system of record.
- Redis/BullMQ transports retry-safe asynchronous jobs; it is not the source of truth.
- FastAPI owns deterministic price/feed/recommendation computation. It does not own order or inventory records.

## Key request flow: checkout
1. Customer authenticates and adds a SKU to their cart.
2. Express loads the cart and current stock rows from PostgreSQL.
3. A serializable transaction conditionally increments `reserved` only when available stock is sufficient.
4. The transaction creates the order, order lines, reservation records and pending sandbox payment, then clears the cart.
5. A payment webhook is HMAC verified and event-ID deduplicated before the order is marked paid and reserved stock is consumed.
6. If payment does not arrive before expiry, the worker marks the reservation expired and releases reserved quantity.

## Reliability and observability
Every API response receives an `x-request-id`. API errors use a stable `{error:{code,message,requestId?}}` shape. Health and readiness endpoints are separate. Worker errors are logged with job IDs. Extend these with production metrics, tracing and alerting for a real deployment.
