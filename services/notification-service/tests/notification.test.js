const request = require('supertest');
const app = require('../src/index');

describe('notification-service', () => {
  it('GET /health returns ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('POST /notifications/email creates notification', async () => {
    const res = await request(app)
      .post('/notifications/email')
      .send({ to: 'user@novapay.com', subject: 'Payment confirmed', body: 'Your payment of ₹500 was successful.' });
    expect(res.status).toBe(201);
    expect(res.body.notification.type).toBe('email');
  });

  it('POST /notifications/sms creates notification', async () => {
    const res = await request(app)
      .post('/notifications/sms')
      .send({ to: '+917013906299', message: 'OTP: 482910' });
    expect(res.status).toBe(201);
    expect(res.body.notification.type).toBe('sms');
  });

  it('POST /notifications/email returns 400 without required fields', async () => {
    const res = await request(app).post('/notifications/email').send({ body: 'test' });
    expect(res.status).toBe(400);
  });

  it('GET /notifications returns all notifications', async () => {
    const res = await request(app).get('/notifications');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});
