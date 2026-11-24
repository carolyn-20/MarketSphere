# Data model

```mermaid
erDiagram
  USER ||--o| SELLER : owns
  SELLER ||--o{ PRODUCT : lists
  PRODUCT ||--o{ SKU : has
  SKU ||--o{ STOCK : stocked_as
  WAREHOUSE ||--o{ STOCK : stores
  STOCK ||--o{ STOCK_MOVEMENT : records
  SKU ||--o{ RESERVATION : reserved
  USER ||--o| CART : owns
  CART ||--o{ CART_ITEM : contains
  USER ||--o{ ORDER : places
  ORDER ||--o{ ORDER_ITEM : contains
  ORDER ||--o| PAYMENT : paid_by
  ORDER ||--o| SHIPMENT : fulfilled_by
  PRODUCT ||--o{ REVIEW : receives
  SELLER ||--o{ SETTLEMENT : paid_through
```

Important constraints include unique email, seller-per-user, product slug, SKU code, stock per SKU/warehouse, cart item per cart/SKU, order idempotency key, one payment/shipment per order, one review per product/user, and unique stock movement idempotency key.

Stock availability is `onHand - reserved`. Checkout reserves within a database transaction. Successful payment consumes both `onHand` and `reserved`; expired reservations release `reserved` only. The stock movement ledger records explicit warehouse adjustments.
