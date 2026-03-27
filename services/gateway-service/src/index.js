const express = require('express');
const httpProxy = require('http-proxy-middleware');
const app = express();
app.use(express.json());

// ── Service registry ──────────────────────────────────────────
// In production these come from Kubernetes DNS (service-name.namespace.svc.cluster.local)
const SERVICES = {
  auth:         process.env.AUTH_SERVICE_URL         || 'http://auth-service:3001',
  payment:      process.env.PAYMENT_SERVICE_URL      || 'http://payment-service:3002',
  notification: process.env.NOTIFICATION_SERVICE_URL || 'http://notification-service:3003',
  transaction:  process.env.TRANSACTION_SERVICE_URL  || 'http://transaction-service:3004',
  account:      process.env.ACCOUNT_SERVICE_URL      || 'http://account-service:3005',
};

// ── Health ────────────────────────────────────────────────────
app.get('/health', (req, res) => res.json({ status: 'ok', service: 'gateway-service', routes: Object.keys(SERVICES) }));

// ── Auth middleware ───────────────────────────────────────────
// In a real setup: verify JWT from AWS Secrets Manager public key
function authenticate(req, res, next) {
  const token = req.headers.authorization;
  if (!token && req.path !== '/health') {
    return res.status(401).json({ error: 'Missing Authorization header' });
  }
  // TODO: validate JWT signature against Secrets Manager-stored public key
  next();
}

// ── Proxy routes ──────────────────────────────────────────────
app.use('/api/auth',         authenticate, (req, res) => res.redirect(SERVICES.auth + req.path.replace('/api/auth', '')));
app.use('/api/payments',     authenticate, (req, res) => res.redirect(SERVICES.payment + req.path.replace('/api/payments', '')));
app.use('/api/notifications',authenticate, (req, res) => res.redirect(SERVICES.notification + req.path.replace('/api/notifications', '')));
app.use('/api/transactions', authenticate, (req, res) => res.redirect(SERVICES.transaction + req.path.replace('/api/transactions', '')));
app.use('/api/accounts',     authenticate, (req, res) => res.redirect(SERVICES.account + req.path.replace('/api/accounts', '')));

// ── 404 handler ───────────────────────────────────────────────
app.use((req, res) => res.status(404).json({ error: `Route ${req.path} not found` }));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`gateway-service running on port ${PORT}`));

module.exports = app;
