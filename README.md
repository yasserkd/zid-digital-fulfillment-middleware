# Universal Digital Fulfillment Middleware (MVP)

This small application listens for purchase events from Zid and sends a request to any external API to grant access for the buyer. It is designed to be simple and editable by non‑developers.

## 1. Prerequisites
- Hosting: any server or service that can run Node.js or Docker
- API Keys: the external system’s OAuth2 Client ID and Client Secret
- Webhook Secret: the shared secret from Zid for webhook verification

## 2. Installation
- Option A: Docker
  - Ensure Docker is installed
  - Create a `.env` file (see Configuration Guide)
  - Run:
    - `docker build -t zid-middleware .`
    - `docker run -p 3000:3000 --env-file .env zid-middleware`
- Option B: Node.js
  - Ensure Node.js v18 or newer is installed
  - Run:
    - `npm install`
    - Create a `.env` file (see Configuration Guide)
    - `npm start`

## 3. Configuration Guide
- Create a file named `.env` in the project folder. Example:
  - `PORT=3000` (server port)
  - `ZID_WEBHOOK_SECRET=your-zid-secret` (used to verify webhooks)
  - `AUTH_URL=https://example.com/oauth/token` (external system OAuth2 URL)
  - `GRANT_URL=https://example.com/api/grant` (external system grant URL)
  - `CLIENT_ID=your-client-id`
  - `CLIENT_SECRET=your-client-secret`
  - `AUTH_SCOPE=` (optional, can be left empty)
  - `MOCK_MODE=false` (set `true` to test without calling any external API)
- Edit the file `data/products.json` to map Zid SKUs to the external system product IDs. Example:
  - `{ "BASIC-PLAN": "remote_product_001" }`
- Edit the file `data/fields.json` to map data from the Zid order JSON to the external API field names. Example:
  - `{ "user_email": "customer.email", "order_id": "id" }`

## 4. Testing
- Health Check:
  - `curl http://localhost:3000/health`
- Webhook Simulation:
  - Prepare a sample order JSON (save as `order.json`):
```
{
  "id": "ZID-ORDER-123",
  "created_at": "2025-01-01T12:00:00Z",
  "customer": { "email": "buyer@example.com", "name": "Buyer Test", "phone": "+123456789" },
  "products": [ { "sku": "BASIC-PLAN", "qty": 1 } ]
}
```
  - Calculate the signature using your `ZID_WEBHOOK_SECRET` (if unsure, set `MOCK_MODE=true` and use the placeholder below).
  - Send the webhook:
    - `curl -X POST http://localhost:3000/webhook/zid -H "Content-Type: application/json" -H "X-Zid-Webhook-Signature: <placeholder>" -d @order.json`
  - Response includes a result per product. If `MOCK_MODE=true`, the adapter returns a fake success without contacting any external API.
