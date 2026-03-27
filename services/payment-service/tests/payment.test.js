const request = require('supertest');
const app = require('../src/index');

describe('payment-service', () => {
  it('GET /health returns ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.service).toBe('payment-service');
  });

  it('POST /payments/process processes a valid payment', async () => {
    const res = await request(app)
      .post('/payments/process')
      .send({ amount: 500, currency: 'INR', userId: 'user-001' });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('SUCCESS');
    expect(res.body.paymentId).toMatch(/^PAY-/);
  });

  it('POST /payments/process returns 400 without required fields', async () => {
    const res = await request(app)
      .post('/payments/process')
      .send({ amount: 100 });
    expect(res.status).toBe(400);
  });

  it('POST /payments/process returns 400 for zero amount', async () => {
    const res = await request(app)
      .post('/payments/process')
      .send({ amount: 0, currency: 'INR', userId: 'user-001' });
    expect(res.status).toBe(400);
  });

  it('GET /payments/:paymentId returns payment status', async () => {
    const res = await request(app).get('/payments/PAY-123456');
    expect(res.status).toBe(200);
    expect(res.body.paymentId).toBe('PAY-123456');
  });
});
