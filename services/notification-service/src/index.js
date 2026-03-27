const express = require('express');
const app = express();
app.use(express.json());

// ── Prometheus metrics ─────────────────────────────────────────
const client = require('prom-client');
const register = new client.Registry();
client.collectDefaultMetrics({ register });

const httpRequestCounter = new client.Counter({
  name: 'notification_http_requests_total',
  help: 'Total HTTP requests for notification-service',
  labelNames: ['method', 'route', 'status'],
  registers: [register],
});

// ── In-memory notification log (demo) ─────────────────────────
const notifications = [];

// ── Routes ────────────────────────────────────────────────────
app.get('/health', (req, res) => res.json({ status: 'ok', service: 'notification-service' }));

app.post('/notifications/email', (req, res) => {
  const { to, subject, body } = req.body;
  if (!to || !subject) return res.status(400).json({ error: 'to and subject are required' });

  const notification = {
    id: Date.now().toString(),
    type: 'email',
    to,
    subject,
    body,
    status: 'sent',
    sentAt: new Date().toISOString(),
  };
  notifications.push(notification);
  httpRequestCounter.inc({ method: 'POST', route: '/notifications/email', status: 201 });
  res.status(201).json({ message: 'Email notification queued', notification });
});

app.post('/notifications/sms', (req, res) => {
  const { to, message } = req.body;
  if (!to || !message) return res.status(400).json({ error: 'to and message are required' });

  const notification = {
    id: Date.now().toString(),
    type: 'sms',
    to,
    message,
    status: 'sent',
    sentAt: new Date().toISOString(),
  };
  notifications.push(notification);
  httpRequestCounter.inc({ method: 'POST', route: '/notifications/sms', status: 201 });
  res.status(201).json({ message: 'SMS notification queued', notification });
});

app.get('/notifications', (req, res) => {
  httpRequestCounter.inc({ method: 'GET', route: '/notifications', status: 200 });
  res.json(notifications);
});

app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

const PORT = process.env.PORT || 3003;
app.listen(PORT, () => console.log(`notification-service running on port ${PORT}`));

module.exports = app;
