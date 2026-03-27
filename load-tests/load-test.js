// k6 Load Test — Zero-Downtime Blue/Green Verification
// Run: k6 run load-test.js
// Purpose: Verify zero errors during live traffic switch from blue → green

import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter, Rate } from 'k6/metrics';

const errorCount  = new Counter('errors');
const successRate = new Rate('success_rate');

export const options = {
  // Stages simulate real load during a Blue/Green switch
  stages: [
    { duration: '30s', target: 50  },  // ramp up to 50 VUs
    { duration: '2m',  target: 50  },  // hold at 50 VUs (Blue/Green switch happens here)
    { duration: '30s', target: 100 },  // ramp up further — verify green can handle peak
    { duration: '1m',  target: 100 },  // hold at peak
    { duration: '30s', target: 0   },  // ramp down
  ],
  thresholds: {
    // These MUST pass for Blue/Green to be considered zero-downtime
    http_req_failed:   ['rate<0.001'],    // <0.1% error rate — effectively zero
    http_req_duration: ['p(95)<500'],     // 95% of requests under 500ms
    success_rate:      ['rate>0.999'],    // 99.9% success
  },
};

const BASE_URL = __ENV.GATEWAY_URL || 'http://localhost:3000';

export default function () {
  // ── Health check — must always return 200 ────────────────────
  const healthRes = http.get(`${BASE_URL}/health`);
  const healthOk = check(healthRes, {
    'health status 200': (r) => r.status === 200,
    'health body ok':    (r) => r.json('status') === 'ok',
  });
  if (!healthOk) errorCount.add(1);
  successRate.add(healthOk);

  sleep(0.5);

  // ── Simulate transaction flow ─────────────────────────────────
  const txPayload = JSON.stringify({
    fromAccount: 'ACC-001',
    toAccount:   'ACC-002',
    amount:      Math.floor(Math.random() * 1000) + 1,
    currency:    'INR',
    type:        'transfer',
  });

  const txRes = http.post(
    `${BASE_URL}/api/transactions`,
    txPayload,
    {
      headers: {
        'Content-Type':  'application/json',
        'Authorization': 'Bearer test-token',
      },
    }
  );

  const txOk = check(txRes, {
    'transaction status 2xx': (r) => r.status >= 200 && r.status < 300,
    'transaction has id':     (r) => r.json('id') !== undefined,
  });
  if (!txOk) errorCount.add(1);
  successRate.add(txOk);

  sleep(1);
}

export function handleSummary(data) {
  // Print MTTD/DORA-friendly summary to stdout
  const successPct = (data.metrics.success_rate.values.rate * 100).toFixed(2);
  const p95        = data.metrics.http_req_duration.values['p(95)'].toFixed(0);
  const errorRate  = (data.metrics.http_req_failed.values.rate * 100).toFixed(3);

  console.log('\n════════════════ Blue/Green Zero-Downtime Report ════════════════');
  console.log(`✅ Success Rate : ${successPct}%  (threshold: >99.9%)`);
  console.log(`⏱  p95 Latency  : ${p95}ms        (threshold: <500ms)`);
  console.log(`❌ Error Rate   : ${errorRate}%   (threshold: <0.1%)`);
  console.log('═════════════════════════════════════════════════════════════════\n');

  return { stdout: JSON.stringify(data, null, 2) };
}
