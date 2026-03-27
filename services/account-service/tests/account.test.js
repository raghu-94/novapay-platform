const request = require('supertest');
const app = require('../src/index');

describe('account-service', () => {
  let createdAccountId;

  it('GET /health returns ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('POST /accounts creates an account', async () => {
    const res = await request(app)
      .post('/accounts')
      .send({ userId: 'user-001', name: 'Raghavendra Savings', type: 'savings' });
    expect(res.status).toBe(201);
    expect(res.body.id).toMatch(/^ACC-/);
    expect(res.body.balance).toBe(0);
    createdAccountId = res.body.id;
  });

  it('GET /accounts/:id returns the account', async () => {
    const res = await request(app).get(`/accounts/${createdAccountId}`);
    expect(res.status).toBe(200);
    expect(res.body.userId).toBe('user-001');
  });

  it('PATCH /accounts/:id/balance updates balance', async () => {
    const res = await request(app)
      .patch(`/accounts/${createdAccountId}/balance`)
      .send({ delta: 1000 });
    expect(res.status).toBe(200);
    expect(res.body.balance).toBe(1000);
  });

  it('GET /accounts/:id returns 404 for unknown account', async () => {
    const res = await request(app).get('/accounts/ACC-INVALID');
    expect(res.status).toBe(404);
  });
});
