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
- `N8N_API_KEY` (optional): if your n8n needs an API key, it will be sent as `X-N8N-API-KEY`

## API

- `POST /api/auth/signup` { email, password, name? } → { user, token }
- `POST /api/auth/login` { email, password } → { user, token }
- `GET /api/ads` (Bearer token) → { ads: [...] }
- `POST /api/ads/create` (Bearer token)
  - Body: { productName, aboutProduct?, mainMessage?, tone, includeCta?, ctaText?, images?[] }
  - Server forwards to n8n with: { brand: "Playstation", product: productName, goal: "Increase brand awareness", audience: "Young Genz boys", tone }
  - Persists ad and returns summary { id, headline, body, cta, imageUrl, n8n }
- `GET /api/proxy-image?url=...` → streams image from n8n (adds X-N8N-API-KEY if set)

## Notes
- SQLite schema auto-creates on startup.
- For production, set strong `JWT_SECRET` and consider moving to a managed DB.
