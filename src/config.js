const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

// Load environment variables early so all modules see them
dotenv.config();

function safeReadJson(relPath) {
  const fullPath = path.resolve(process.cwd(), relPath);
  try {
    const data = fs.readFileSync(fullPath, 'utf-8');
    return JSON.parse(data);
  } catch (err) {
    // Comment: reading from JSON file keeps logic externalized for zero hardcoding
    console.error(JSON.stringify({ level: 'error', msg: 'Failed to read JSON', file: relPath, error: err.message }));
    return {};
  }
}

function getEnv(name, defaultValue = undefined) {
  const val = process.env[name];
  if (val === undefined || val === '') return defaultValue;
  return val;
}

const config = {
  server: {
    port: Number(getEnv('PORT', 3000)),
  },
  security: {
    zidWebhookSecret: getEnv('ZID_WEBHOOK_SECRET', ''),
  },
  adapter: {
    authUrl: getEnv('AUTH_URL', ''),
    grantUrl: getEnv('GRANT_URL', ''),
    clientId: getEnv('CLIENT_ID', ''),
    clientSecret: getEnv('CLIENT_SECRET', ''),
    scope: getEnv('AUTH_SCOPE', ''),
    mockMode: getEnv('MOCK_MODE', 'false') === 'true',
  },
  mappings: {
    products: safeReadJson('data/products.json'),
    fields: safeReadJson('data/fields.json'),
  },
};

module.exports = config;
