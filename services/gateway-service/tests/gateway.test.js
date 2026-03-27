const request = require('supertest');
const app = require('../src/index');

describe('gateway-service', () => {
  it('GET /health returns ok with all services listed', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.routes).toContain('auth');
    expect(res.body.routes).toContain('payment');
  });

  it('Returns 401 without Authorization header on protected routes', async () => {
    const res = await request(app).get('/api/accounts');
    expect(res.status).toBe(401);
  });
});
