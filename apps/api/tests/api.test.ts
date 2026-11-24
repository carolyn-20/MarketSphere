import request from 'supertest';
import app from '../src/server';

describe('MarketSphere API contract basics', () => {
  it('returns health status', async () => {
    const response = await request(app).get('/health');
    expect(response.status).toBe(200);
    expect(response.body.status).toBe('ok');
  });
  it('rejects malformed login input', async () => {
    const response = await request(app).post('/api/v1/auth/login').send({ email: 'not-an-email', password: 'x' });
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });
  it('does not allow unauthenticated cart access', async () => {
    const response = await request(app).get('/api/v1/cart');
    expect(response.status).toBe(401);
  });
});
