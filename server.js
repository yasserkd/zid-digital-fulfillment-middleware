const express = require('express');
const bodyParser = require('body-parser');
const crypto = require('crypto');
const config = require('./src/config');
const GenericRestAdapter = require('./src/adapters/generic-rest');

// Comment: Using raw body capture to support HMAC signature verification
const app = express();
app.use(bodyParser.json({ verify: (req, res, buf) => { req.rawBody = buf; } }));

// Helper: get nested value via dot-path (e.g., customer.email)
function getByPath(obj, path) {
  if (!path) return undefined;
  return path.split('.').reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : undefined), obj);
}

// Build payload using dynamic field mappings
function buildPayload(order, extra) {
  const out = {};
  const fields = config.mappings.fields || {};
  for (const remoteField in fields) {
    const p = fields[remoteField];
    out[remoteField] = getByPath(order, p);
  }
  return { ...out, ...extra };
}

// Verify Zid webhook signature (placeholder: HMAC SHA256 of raw body with shared secret)
function verifyZidSignature(req) {
  try {
    const secret = config.security.zidWebhookSecret || '';
    const headerSig = req.headers['x-zid-webhook-signature'];
    if (!secret || !headerSig) return false;
    const hmac = crypto.createHmac('sha256', secret).update(req.rawBody || Buffer.from('')).digest('hex');
    // Comment: exact algorithm may differ; this is a placeholder strategy
    return hmac === headerSig;
  } catch (_) {
    return false;
  }
}

// Initialize adapter using externalized config
const adapter = new GenericRestAdapter({
  authUrl: config.adapter.authUrl,
  grantUrl: config.adapter.grantUrl,
  clientId: config.adapter.clientId,
  clientSecret: config.adapter.clientSecret,
  scope: config.adapter.scope,
  mockMode: config.adapter.mockMode,
});

app.post('/webhook/zid', async (req, res) => {
  // Security check
  if (!verifyZidSignature(req)) {
    console.warn(JSON.stringify({ level: 'warn', msg: 'Invalid signature' }));
    return res.status(401).json({ ok: false, error: 'invalid_signature' });
  }

  const order = req.body || {};
  const products = order.products || order.items || [];

  const results = [];
  for (const item of products) {
    const sku = item.sku || item.SKU || item.sku_code || item.code;
    const remoteProductId = config.mappings.products[sku];
    if (!remoteProductId) {
      results.push({ sku, status: 'skipped', reason: 'no_mapping' });
      continue;
    }

    const payload = buildPayload(order, { product_id: remoteProductId });

    try {
      const grant = await adapter.grantAccess(payload);
      console.log(JSON.stringify({ level: 'info', action: 'grant', sku, remoteProductId, result: grant }));
      results.push({ sku, status: grant.status, detail: grant });
    } catch (err) {
      // Comment: gracefully handle adapter errors to avoid crashing the server
      console.error(JSON.stringify({ level: 'error', action: 'grant', sku, error: err.message }));
      results.push({ sku, status: 'error', error: err.message });
    }
  }

  res.json({ ok: true, results });
});

// Health endpoint for simple monitoring
app.get('/health', (req, res) => res.json({ ok: true }));

const port = config.server.port;
app.listen(port, () => {
  console.log(JSON.stringify({ level: 'info', msg: 'server_started', port }));
});

