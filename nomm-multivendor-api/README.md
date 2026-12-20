# Nomm Multivendor API (`nomm`)

Secure Node.js + Express + Apollo GraphQL + WebSocket Subscriptions + Mongoose backend connecting to MongoDB Atlas database **`nomm`**.

## Local Development

1. Copy `.env.example` to `.env` and fill in your credentials (never commit `.env`).
2. Install dependencies:
   ```bash
   npm install
   ```
3. Verify database connection & indexes on `nomm`:
   ```bash
   npm run verify:db
   ```
4. Verify Cloudflare R2 object storage (upload, public read, delete):
   ```bash
   npm run verify:r2
   ```
5. Seed demo data (idempotent — only inserts into empty collections):
   ```bash
   npm run seed
   ```
6. Start the API server:
   ```bash
   npm run dev
   ```
7. Run integration, security & WebSocket tests:
   ```bash
   npm test
   ```

## Production Hosting Environment Variables (Railway / Render)

Set these environment variables in your hosting dashboard (never hardcode in source or commit `.env`):

- `NODE_ENV=production`
- `PORT=8001` (or platform-provided `PORT`)
- `MONGO_URI=mongodb+srv://<nomm_api_user>:<password>@<cluster>/nomm?retryWrites=true&w=majority`
- `MONGO_DB_NAME=nomm`
- `JWT_SECRET=<strong-64-char-random-secret>`
- `JWT_EXPIRES_IN=7d`
- `PUBLIC_TOKEN_SECRET=<another-strong-64-char-random-secret>`
- `PUBLIC_TOKEN_EXPIRES_IN=1h`
- `CORS_ORIGIN=https://your-admin-domain.com,https://your-web-domain.com` (wildcard `*` is blocked in production)
- Cloudflare R2: `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME=nomm`, `R2_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com`, `R2_PUBLIC_URL=https://pub-<hash>.r2.dev` (or Custom Domain in production), `R2_MAX_FILE_SIZE_MB=5`
- Optional Redis Cloud (Upstash TLS `rediss://` for multi-instance GraphQL Subscriptions): `REDIS_URL`
- Optional integrations: `GOOGLE_MAPS_API_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY`, `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`

## Connecting `nomm-multivendor-app`

In `nomm-multivendor-app/.env` (never add `MONGO_URI` here):

```env
EXPO_PUBLIC_GRAPHQL_URL=https://your-api-domain.com/graphql
EXPO_PUBLIC_WS_GRAPHQL_URL=wss://your-api-domain.com/graphql
EXPO_PUBLIC_SERVER_REST_URL=https://your-api-domain.com/
```
