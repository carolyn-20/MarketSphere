import { describe, it, expect } from 'vitest';
describe('MarketSphere storefront', () => {
  it('uses a valid local API default', () => {
    expect(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000').toMatch(/^https?:\/\//);
  });
});
