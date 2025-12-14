const axios = require('axios');
const qs = require('querystring');
const BaseAdapter = require('./base');

// Comment: GenericRestAdapter implements OAuth2 Client Credentials and a generic grant POST
class GenericRestAdapter extends BaseAdapter {
  constructor(opts) {
    super();
    this.authUrl = opts.authUrl;
    this.grantUrl = opts.grantUrl;
    this.clientId = opts.clientId;
    this.clientSecret = opts.clientSecret;
    this.scope = opts.scope || '';
    this.mockMode = !!opts.mockMode;
    this._token = null;
    this._expiresAt = 0;
  }

  async authenticate() {
    if (this.mockMode) {
      // Comment: in mock mode, return a fake token to allow end-to-end testing without external API
      this._token = 'mock-token';
      this._expiresAt = Date.now() + 60 * 60 * 1000;
      return this._token;
    }

    if (this._token && Date.now() < this._expiresAt - 5000) return this._token;

    const body = {
      grant_type: 'client_credentials',
      client_id: this.clientId,
      client_secret: this.clientSecret,
    };
    if (this.scope) body.scope = this.scope;

    try {
      const res = await axios.post(this.authUrl, qs.stringify(body), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        timeout: 15000,
      });
      // Common OAuth2 response fields: access_token and expires_in
      const { access_token, expires_in } = res.data || {};
      if (!access_token) throw new Error('No access_token in auth response');
      this._token = access_token;
      const ttl = typeof expires_in === 'number' ? expires_in * 1000 : 3600 * 1000;
      this._expiresAt = Date.now() + ttl;
      return this._token;
    } catch (err) {
      // Comment: do not crash; surface error upward for graceful handling
      throw new Error(`Auth failed: ${err.message}`);
    }
  }

  async grantAccess(payload) {
    if (this.mockMode) {
      // Comment: return a predictable success payload when mocking
      return { status: 'mocked', payload };
    }

    const token = await this.authenticate();
    try {
      const res = await axios.post(this.grantUrl, payload, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        timeout: 20000,
      });
      return { status: 'success', data: res.data, httpStatus: res.status };
    } catch (err) {
      // Comment: map axios errors to a structured result for logging
      const httpStatus = err.response?.status;
      const data = err.response?.data;
      return { status: 'error', error: err.message, httpStatus, data };
    }
  }
}

module.exports = GenericRestAdapter;
