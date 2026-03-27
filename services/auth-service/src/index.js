const express = require('express');
const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3001;
const SERVICE_NAME = 'auth-service';

// Health check — required for Kubernetes readiness/liveness probes
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: SERVICE_NAME, timestamp: new Date().toISOString() });
});

// Simulate login endpoint
app.post('/auth/login', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'username and password required' });
  }
  // In real app: validate against DB. Here we simulate success.
  if (username === 'demo' && password === 'password123') {
    return res.json({
      token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.demo',
      user: { id: 1, username, role: 'user' },
      expiresIn: '1h'
    });
  }
  return res.status(401).json({ error: 'Invalid credentials' });
});

// Simulate token validation
app.get('/auth/validate', (req, res) => {
  const token = req.headers['authorization']?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'No token provided' });
  res.json({ valid: true, userId: 1, role: 'user' });
});

app.listen(PORT, () => {
  console.log(`[${SERVICE_NAME}] Running on port ${PORT}`);
  console.log(`[${SERVICE_NAME}] Environment: ${process.env.NODE_ENV || 'development'}`);
});

module.exports = app;
