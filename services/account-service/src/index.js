const express = require('express');
const app = express();
app.use(express.json());

// ── Prometheus metrics ─────────────────────────────────────────
const client = require('prom-client');
const register = new client.Registry();
client.collectDefaultMetrics({ register });

const accountGauge = new client.Gauge({
  name: 'account_balance_inr',
  help: 'Current balance per account in INR',
  labelNames: ['account_id'],
  registers: [register],
});

// ── In-memory store (demo) ─────────────────────────────────────
const accounts = new Map();

// ── Routes ────────────────────────────────────────────────────
app.get('/health', (req, res) => res.json({ status: 'ok', service: 'account-service' }));

app.post('/accounts', (req, res) => {
  const { userId, name, type } = req.body;
  if (!userId || !name) return res.status(400).json({ error: 'userId and name are required' });

  const account = {
    id: `ACC-${Date.now()}`,
    userId,
    name,
    type: type || 'savings',
    balance: 0,
    currency: 'INR',
    createdAt: new Date().toISOString(),
    status: 'active',
  };
  accounts.set(account.id, account);
  accountGauge.set({ account_id: account.id }, 0);
  res.status(201).json(account);
});

app.get('/accounts/:id', (req, res) => {
  const account = accounts.get(req.params.id);
  if (!account) return res.status(404).json({ error: 'Account not found' });
  res.json(account);
});

app.patch('/accounts/:id/balance', (req, res) => {
  const account = accounts.get(req.params.id);
  if (!account) return res.status(404).json({ error: 'Account not found' });

  const { delta } = req.body; // positive = credit, negative = debit
  account.balance += delta;
  account.updatedAt = new Date().toISOString();
  accounts.set(account.id, account);
  accountGauge.set({ account_id: account.id }, account.balance);

  res.json(account);
});

app.get('/accounts', (req, res) => {
  const { userId } = req.query;
  const result = userId
    ? [...accounts.values()].filter(a => a.userId === userId)
    : [...accounts.values()];
  res.json(result);
});

app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

const PORT = process.env.PORT || 3005;
app.listen(PORT, () => console.log(`account-service running on port ${PORT}`));

module.exports = app;
