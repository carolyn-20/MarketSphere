from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_health():
    assert client.get("/health").json()["status"] == "ok"

def test_pricing_math():
    response = client.post("/pricing/quote", json={
        "base_price_cents": 10000, "promotion_percent": 10, "commission_percent": 10
    })
    assert response.status_code == 200
    assert response.json()["sale_price_cents"] == 9000
    assert response.json()["seller_net_cents"] == 8100

def test_feed_normalization_and_duplicate_detection():
    response = client.post("/feeds/normalize", json=[
        {"sku": " ab-1 ", "name": "  Sample   Item ", "price_cents": 1200, "category": "home"},
        {"sku": "AB-1", "name": "Duplicate", "price_cents": 1200, "category": "home"}
    ])
    assert response.json()["accepted_count"] == 1
    assert response.json()["rejected_count"] == 1
    assert response.json()["accepted"][0]["sku"] == "AB-1"

def test_recommendations_explain_fallback():
    response = client.post("/recommendations", json={"limit": 3})
    assert response.status_code == 200
    assert len(response.json()["items"]) == 3
    assert "fallback" in response.json()["explanation"]
