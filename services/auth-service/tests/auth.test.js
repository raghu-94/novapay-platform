const request = require('supertest');
const app = require('../src/index');

describe('Auth Service', () => {
  test('GET /health returns 200', async () => {
    const res = await request(app).get('/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.service).toBe('auth-service');
  });

  test('POST /auth/login with valid credentials returns token', async () => {
    const res = await request(app)
      .post('/auth/login')
      .send({ username: 'demo', password: 'password123' });
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('token');
    expect(res.body.user.username).toBe('demo');
  });

  test('POST /auth/login with invalid credentials returns 401', async () => {
    const res = await request(app)
      .post('/auth/login')
      .send({ username: 'demo', password: 'wrongpassword' });
    expect(res.statusCode).toBe(401);
  });

  test('POST /auth/login without body returns 400', async () => {
    const res = await request(app).post('/auth/login').send({});
    expect(res.statusCode).toBe(400);
  });

  test('GET /auth/validate without token returns 401', async () => {
    const res = await request(app).get('/auth/validate');
    expect(res.statusCode).toBe(401);
  });
});
