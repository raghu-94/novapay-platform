const express = require('express');
const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3002;
const SERVICE_NAME = 'payment-service';

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: SERVICE_NAME, timestamp: new Date().toISOString() });
});

// Simulate payment processing
app.post('/payments/process', (req, res) => {
  const { amount, currency, userId } = req.body;
  if (!amount || !currency || !userId) {
    return res.status(400).json({ error: 'amount, currency, and userId are required' });
  }
  if (amount <= 0) {
    return res.status(400).json({ error: 'amount must be greater than 0' });
  }
  // Simulate payment ID generation
  const paymentId = `PAY-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
  res.json({
    paymentId,
    status: 'SUCCESS',
    amount,
    currency,
    userId,
    processedAt: new Date().toISOString()
  });
});

// Get payment status
app.get('/payments/:paymentId', (req, res) => {
  const { paymentId } = req.params;
  res.json({
    paymentId,
    status: 'SUCCESS',
    amount: 1000,
    currency: 'INR',
    processedAt: new Date().toISOString()
  });
});

app.listen(PORT, () => {
  console.log(`[${SERVICE_NAME}] Running on port ${PORT}`);
});

module.exports = app;
