const express = require('express');
const app = express();
app.use(express.json());

// ── Prometheus metrics ─────────────────────────────────────────
const client = require('prom-client');
const register = new client.Registry();
client.collectDefaultMetrics({ register });

const txCounter = new client.Counter({
  name: 'transaction_total',
  help: 'Total transactions processed',
  labelNames: ['type', 'status'],
  registers: [register],
});

const txDuration = new client.Histogram({
  name: 'transaction_processing_duration_seconds',
  help: 'Transaction processing duration in seconds',
  buckets: [0.1, 0.5, 1, 2, 5],
  registers: [register],
});

// ── In-memory store (demo) ─────────────────────────────────────
const transactions = [];

// ── Routes ────────────────────────────────────────────────────
app.get('/health', (req, res) => res.json({ status: 'ok', service: 'transaction-service' }));

app.post('/transactions', (req, res) => {
  const end = txDuration.startTimer();
  const { fromAccount, toAccount, amount, currency, type } = req.body;

  if (!fromAccount || !toAccount || !amount) {
    return res.status(400).json({ error: 'fromAccount, toAccount, and amount are required' });
  }

  const transaction = {
    id: `TXN-${Date.now()}`,
    fromAccount,
    toAccount,
    amount: parseFloat(amount),
    currency: currency || 'INR',
    type: type || 'transfer',
    status: 'completed',
    createdAt: new Date().toISOString(),
  };

  transactions.push(transaction);
  txCounter.inc({ type: transaction.type, status: 'completed' });
  end({ type: transaction.type });

  res.status(201).json(transaction);
});

app.get('/transactions', (req, res) => {
  const { accountId } = req.query;
  const result = accountId
    ? transactions.filter(t => t.fromAccount === accountId || t.toAccount === accountId)
    : transactions;
  res.json(result);
});

app.get('/transactions/:id', (req, res) => {
  const tx = transactions.find(t => t.id === req.params.id);
  if (!tx) return res.status(404).json({ error: 'Transaction not found' });
  res.json(tx);
});

app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

const PORT = process.env.PORT || 3004;
app.listen(PORT, () => console.log(`transaction-service running on port ${PORT}`));

module.exports = app;
