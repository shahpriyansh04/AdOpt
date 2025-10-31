# AdOpt Backend (Express + SQLite)

## Setup

1. Create `.env` in this folder (see variables below).
2. Install deps and run the server:

```bash
# from repository root
cd backend
npm install
npm run dev
```

Server runs at `http://localhost:${PORT:-4000}`.

## Environment variables

- `PORT`: default `4000`
- `CORS_ORIGIN`: comma-separated list, default `http://localhost:3000`
- `JWT_SECRET`: secret for JWT signing
- `SQLITE_DIR`: directory for sqlite file, default `.data`
- `SQLITE_FILE`: filename, default `adopt.sqlite`
- `N8N_GENERATE_AD_URL`: your n8n webhook URL to generate ads
  - Format: `https://your-n8n-instance.com/webhook/generate-ad` or `https://your-n8n-instance.com/webhook/generate-ad/...`
  - **Important**: The workflow must be **ACTIVATED** in n8n for the webhook to work
- `N8N_API_KEY` (optional): if your n8n needs an API key, it will be sent as `X-N8N-API-KEY`

## Troubleshooting n8n Webhook Issues

If you see "The requested webhook 'generate-ad' is not registered":

1. **Activate the workflow**: In n8n, make sure your webhook workflow is **ACTIVATED** (toggle the switch in the top right)
2. **Check webhook URL**: Verify your `N8N_GENERATE_AD_URL` matches the webhook URL shown in n8n
   - Click on the Webhook node in your workflow
   - Copy the "Production URL" or "Test URL" (use Production for production)
   - Make sure it's the full URL including the `/webhook/...` path
3. **Check webhook path**: The webhook path/name in the URL must match what's configured in n8n
4. **Test the webhook**: Try calling the webhook URL directly with a POST request to verify it works
5. **Check n8n API key**: If your n8n instance requires authentication, make sure `N8N_API_KEY` is set correctly

## API

- `POST /api/auth/signup` { email, password, name? } → { user, token }
- `POST /api/auth/login` { email, password } → { user, token }
- `GET /api/ads` (Bearer token) → { ads: [...] }
- `POST /api/ads/create` (Bearer token)
  - Body: { productName, aboutProduct?, mainMessage (advertisement goal)?, targetAudience?, tone, includeCta?, ctaText?, images?[] }
  - Server forwards to n8n with: { brand, product: productName, goal: "Increase brand awareness", audience: targetAudience || "Young Genz boys", tone }
  - Persists ad and returns summary { id, headline, body, cta, imageUrl, n8n }
- `GET /api/proxy-image?url=...` → streams image from n8n (adds X-N8N-API-KEY if set)

## Notes
- SQLite schema auto-creates on startup.
- For production, set strong `JWT_SECRET` and consider moving to a managed DB.
