# Architecture decision records

## ADR-001: PostgreSQL is the marketplace source of truth
Orders, stock, reservations, payments, returns and seller state live in PostgreSQL. Redis is used only for asynchronous work. This avoids split-brain ownership.

## ADR-002: Conditional inventory update inside a transaction
Checkout conditionally increments reserved stock only if available quantity is sufficient. A serializable transaction protects the multi-line order operation. The last-unit race is a mandatory regression test.

## ADR-003: FastAPI is a bounded computation service
The Python service calculates prices, normalizes catalog feeds and returns explainable recommendation candidates. It does not duplicate authoritative order or stock data.

## ADR-004: Sandbox integrations are explicit
Payment and shipping callback paths demonstrate signature checking and deduplication without pretending to connect to real providers. Real integrations need provider-specific adapters and credentials.
