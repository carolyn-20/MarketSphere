# Incident simulation playbooks

Each exercise must be reproduced in a disposable environment. Capture initial conditions, request IDs, relevant logs, database state, root cause, fix, regression test and post-fix verification.

## 1. Overselling / last item
- Set a SKU's available quantity to one (`onHand=1`, `reserved=0`).
- Authenticate two customers and add that SKU to both carts.
- Fire both checkout requests concurrently with different idempotency keys.
- Expected: one transaction reserves the unit; the other receives `OUT_OF_STOCK` or a serialization conflict. Never allow `reserved > onHand`.

## 2. Stale stock / abandoned reservation
- Create a pending order and force its active reservation expiry into the past in the test DB.
- Run the expiry worker.
- Expected: reservation transitions once from ACTIVE to EXPIRED and reserved quantity is released once.

## 3. Payment/order mismatch
- Send a payment webhook with an unknown order ID; verify no order is mutated.
- Send a valid signed event for a pending order; verify payment/order state and stock consumption are consistent.
- Replay the same event ID; expected response reports deduplication and no second stock decrement.

## 4. Slow search
- Load synthetic catalog volume, inspect query plan and response latency.
- Use pagination and indexes; record baseline and after-change measurements. Do not claim optimization without measured evidence.

## 5. Failed shipping callback
- Send an invalid signature; expect 401 and no shipment mutation.
- Retry with a valid signed unique event ID; verify shipment status and provider reference.

## 6. Duplicate refund
- Replay the same provider refund event ID twice in a provider-adapter test.
- Expected: one refund state transition. Add a unique refund-event/idempotency record before enabling real refunds; the demo adapter intentionally does not move real money.
