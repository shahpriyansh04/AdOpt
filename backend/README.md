# AdOpt backend

Express and SQLite. The tables are created when the server starts.

```sh
npm install
npx playwright install chromium
cp .env.example .env
npm run dev
```

The server listens on port 4000, or on `PORT`. [.env.example](.env.example) describes every variable.

## API

Routes marked (auth) need `Authorization: Bearer <token>`. AI routes also accept `X-Gemini-Key`, a user's own Gemini key. The server uses it for that request only and does not store or log it.

| Route | What it does |
|---|---|
| `GET /health` | Health check |
| `POST /api/auth/signup`, `/login` | Returns `{ user, token }` |
| `GET, PATCH, DELETE /api/auth/me` (auth) | Read, change or delete the account |
| `DELETE /api/auth/me/data` (auth) | Delete brand data, keep the account and credits |
| `GET /api/ai/status` | `own-key`, `server-key` or `demo` |
| `POST /api/ai/verify` (auth) | Check a Gemini key |
| `POST /api/v1/onboarding/initiate` (auth) | Start a crawl, returns a `job_id` |
| `GET /api/v1/onboarding/status/:job_id` (auth) | Progress, then the brand DNA |
| `POST /api/v1/onboarding/instagram` (auth) | Analyse an Instagram account |
| `GET /api/v1/onboarding/user-status` (auth) | Whether the user has brand DNA |
| `GET, DELETE /api/v1/campaigns/suggestions` (auth) | Campaign ideas |
| `POST /api/v1/campaigns/generate` (auth) | Turn a brief into a campaign |
| `GET, POST /api/v1/campaigns`, `GET /:id` (auth) | Campaigns |
| `POST /api/v1/campaigns/:id/creatives` (auth) | Generate a creative, 1 credit |
| `GET, PATCH .../creatives/:id` (auth) | Read or edit a creative |
| `POST .../creatives/:id/image` (auth) | Replace its image, 1 credit |
| `GET /api/payments/packages`, `/credits` (auth) | Packages, balance and history |
| `POST /api/payments/checkout` (auth) | Start a Dodo checkout |
| `POST /api/payments/demo-checkout` (auth) | Simulated purchase, only with `ENABLE_DEMO_PAYMENTS=true` |
| `POST /api/webhooks/dodo` | Signed payment events |
| `GET /api/proxy-image?url=` | Shows images from crawled sites |

## Notes

- **Crawling is limited to public addresses.** Chromium, the plain HTML fallback and the image proxy all refuse private and reserved IP addresses, also after a redirect ([src/lib/net.js](src/lib/net.js)).
- **Demo answers** are built in [src/services/demo.js](src/services/demo.js) and [src/services/demoImage.js](src/services/demoImage.js). They are used only when there is no key. A provider error is always shown as an error.
- `2XvkpXV6QXiqNG3n-GenAI_Ad_Creation.json` is an earlier n8n version of the ad workflow, kept for reference. Nothing uses it.
