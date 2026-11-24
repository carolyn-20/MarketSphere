from fastapi import FastAPI
from pydantic import BaseModel, Field
from typing import Optional

app = FastAPI(title="MarketSphere Pricing, Feed & Recommendation Engine", version="1.0.0")

class PriceRequest(BaseModel):
    base_price_cents: int = Field(gt=0)
    promotion_percent: int = Field(default=0, ge=0, le=80)
    commission_percent: int = Field(default=10, ge=0, le=50)

@app.get("/health")
def health():
    return {"status": "ok", "service": "marketsphere-engine"}

@app.post("/pricing/quote")
def quote(data: PriceRequest):
    sale = round(data.base_price_cents * (100 - data.promotion_percent) / 100)
    commission = round(sale * data.commission_percent / 100)
    return {
        "list_price_cents": data.base_price_cents,
        "sale_price_cents": sale,
        "discount_cents": data.base_price_cents - sale,
        "commission_cents": commission,
        "seller_net_cents": sale - commission,
    }

class FeedItem(BaseModel):
    sku: str = Field(min_length=2, max_length=64)
    name: str = Field(min_length=2, max_length=160)
    price_cents: int = Field(gt=0)
    category: str = Field(min_length=2, max_length=80)

@app.post("/feeds/normalize")
def normalize_feed(items: list[FeedItem]):
    seen, accepted, errors = set(), [], []
    for item in items:
        sku = item.sku.strip().upper()
        if sku in seen:
            errors.append({"sku": sku, "error": "duplicate SKU"})
            continue
        seen.add(sku)
        accepted.append({
            "sku": sku,
            "name": " ".join(item.name.split()),
            "price_cents": item.price_cents,
            "category": item.category.strip().title(),
        })
    return {"accepted": accepted, "errors": errors, "accepted_count": len(accepted), "rejected_count": len(errors)}

class RecommendationRequest(BaseModel):
    product_ids: list[str] = []
    category: Optional[str] = None
    purchased_ids: list[str] = []
    limit: int = Field(default=5, ge=1, le=20)

CATALOG = [
    {"id": "demo-headphones", "name": "Studio Headphones", "category": "Electronics", "score": 0.95},
    {"id": "demo-speaker", "name": "Portable Speaker", "category": "Electronics", "score": 0.88},
    {"id": "demo-tote", "name": "Canvas Everyday Tote", "category": "Accessories", "score": 0.84},
    {"id": "demo-light", "name": "Desk Light Mini", "category": "Home", "score": 0.82},
    {"id": "demo-notebook", "name": "Linen Notebook", "category": "Stationery", "score": 0.75},
]

@app.post("/recommendations")
def recommendations(data: RecommendationRequest):
    excluded = set(data.purchased_ids)
    candidates = [p for p in CATALOG if p["id"] not in excluded]
    reason = "popular fallback: no browsing or purchase history supplied"
    if data.category:
        same = [p for p in candidates if p["category"].lower() == data.category.lower()]
        if same:
            candidates = same + [p for p in candidates if p not in same]
            reason = f"category affinity: {data.category}, then popularity fallback"
    candidates.sort(key=lambda p: p["score"], reverse=True)
    return {
        "items": candidates[:data.limit],
        "explanation": reason,
        "personalized": bool(data.purchased_ids or data.product_ids),
    }
