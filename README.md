# AdOpt

Paste your website, add your Instagram handle, and get ad campaigns that look like your brand.

AdOpt reads a brand's site and Instagram posts, works out its "brand DNA" (colours, tone, values and visual style), and uses that to suggest campaigns and generate ready-to-edit creatives.

## What it does

- **Brand DNA:** crawls several pages of a website with Playwright, extracts the palette, computed styles, images and text, and summarises them with Gemini. Instagram posts can be added to the same profile.
- **Campaign ideas:** suggests campaigns from the brand DNA, or builds one from your own brief.
- **Creatives:** writes headlines, descriptions and calls to action, and generates images for Instagram feed, stories and reels, and for Google Display and Discovery.
- **Editor:** change the copy or generate a new image for any creative.
- **Credits:** each creative costs one credit. Packages are sold through Dodo Payments, with signed webhooks.

## How it works

```mermaid
flowchart LR
  U[Next.js app] --> A[Express API]
  A --> S[Playwright scrapers]
  S --> G[Gemini]
  A --> G
  G --> C[Cloudinary images]
  A --> D[(SQLite)]
  P[Dodo Payments] -->|webhook| A
```

| Part | Built with |
|---|---|
| [`frontend/`](frontend) | Next.js 16, React 19 |
| [`backend/`](backend) | Express, SQLite, Playwright, sharp, JWT |
| AI | Gemini for text and images |

## Run it locally

You need Node.js 20.6 or later. Put your own values in `backend/.env`:

| Variable | Used for |
|---|---|
| `JWT_SECRET` | Signing sessions |
| `GEMINI_API_KEY` | Brand analysis, copy and images |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Image storage |
| `DODO_API_KEY`, `DODO_WEBHOOK_SECRET`, `DODO_ENVIRONMENT` | Payments |
| `CORS_ORIGIN` | Frontend address, `http://localhost:3000` by default |

Start the API on port 4000:

```sh
cd backend
npm install
npx playwright install chromium
npm run dev
```

In a second terminal, start the app on port 3000:

```sh
cd frontend
npm install
npm run dev
```

If the API runs elsewhere, set `NEXT_PUBLIC_API_BASE`.

## More

- [Backend notes](backend/README.md)
- [Database schema](backend/DATABASE_SCHEMA.md)
