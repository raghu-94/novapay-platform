const request = require('supertest');
const app = require('../src/index');

describe('transaction-service', () => {
  it('GET /health returns ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('POST /transactions creates a transaction', async () => {
    const res = await request(app)
      .post('/transactions')
      .send({ fromAccount: 'ACC-001', toAccount: 'ACC-002', amount: 500, currency: 'INR', type: 'transfer' });
    expect(res.status).toBe(201);
    expect(res.body.id).toMatch(/^TXN-/);
    expect(res.body.status).toBe('completed');
  });

  it('POST /transactions returns 400 without required fields', async () => {
    const res = await request(app).post('/transactions').send({ amount: 500 });
    expect(res.status).toBe(400);
  });

  it('GET /transactions returns all transactions', async () => {
    const res = await request(app).get('/transactions');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it('GET /transactions?accountId filters by account', async () => {
    const res = await request(app).get('/transactions?accountId=ACC-001');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});
