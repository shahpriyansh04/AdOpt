# AdOpt

Paste your website, add your Instagram handle, and get ad campaigns that look like your brand.

`Next.js` `React` `Tailwind CSS` `Node.js` `Express` `SQLite` `Gemini` `Playwright` `sharp` `Cloudinary` `Dodo Payments` `JWT`

![A campaign in AdOpt with creatives in several formats](docs/screenshots/campaign.webp)

[Demo](#demo) · [What we built](#what-we-built) · [Tech stack and why](#tech-stack-and-why) · [Decisions](#decisions-worth-explaining) · [Limits](#limits) · [Run it](#run-it-locally)

## Demo

[![AdOpt demo, looping preview](docs/demo/preview.webp)](docs/demo/adopt-demo.mp4)

[Watch the full demo](docs/demo/adopt-demo.mp4) (3 min 34 s, 1440p, no sound). Recorded without API keys: the website crawl, colours, fonts, editor and credits are real. AI text and images, Instagram, payments and metrics are simulated and labelled. The brand is fictional.

## The problem

General AI tools write ads that could belong to anyone. To get something on-brand you have to describe your colours, tone and values each time. AdOpt reads them from what the brand has already published, stores them once as its "brand DNA", and puts them into every prompt.

## What we built

```mermaid
flowchart LR
  U[Next.js app] --> A[Express API]
  A --> S[Playwright crawler]
  S --> G[Gemini]
  A --> G
  G --> C[Cloudinary images]
  A --> D[(SQLite)]
  P[Dodo Payments] -->|signed webhook| A
```

### 1. Brand DNA from a website

![Brand DNA page](docs/screenshots/dna.webp)

- The crawler opens the site in a real browser and follows internal links, up to 10 pages and 50 images.
- It reads fonts and colours from the rendered page, so it sees what visitors see.
- For the palette, it shrinks a screenshot to 100×100, groups similar colours and keeps the five most common.
- Gemini turns the text into a summary, tagline, tone, values and visual style, returned as JSON.
- If the browser can't load the site, AdOpt falls back to the plain HTML and its preview images.
- Instagram posts are analysed separately, then merged with the website into one profile.

### 2. Campaign ideas

AdOpt suggests three campaigns from the brand DNA, each with a different angle: **educate**, **inspire** and **promote**. You can also start from your own brief.

### 3. Creatives for each format

Every format has its own rules, which go into the prompt:

| Format | Headline | Description | Extras |
|---|---|---|---|
| Instagram feed, story, reel | 40 characters | 125 | 30-character button |
| Google Display | 30 | 90 | |
| Google Discovery | 40 | 90 | |
| Google Search | 30 | 90 | 3 more headlines, 2 more descriptions, no image |

### 4. Editor

![Creative editor](docs/screenshots/editor.webp)

Change the copy, font size and brightness, hide parts of the ad, or replace the image. Every edit can be undone.

### 5. Credits and payments

Each creative costs one credit, taken only after it has been generated. Credits are sold through Dodo Payments. The balance sits on the user, and every change is also written to a transactions table.

## Tech stack and why

| Technology | What it does here | Why it fits |
|---|---|---|
| **Next.js 16, React 19** | Landing page, onboarding, dashboard and editor | File-based routes suit an app with many separate screens, and the editor needs React's live state |
| **Express** | API, background crawls, webhooks | Crawls run long after the request ends, which suits a long-running server better than short serverless functions |
| **Playwright** | Opens and reads brand websites | Many sites build their page with JavaScript. A plain download would miss the text, fonts and colours |
| **sharp** | Finds the colour palette | Fast resizing, and counting pixels gives a repeatable palette without paying for a model call |
| **Gemini** | Brand analysis, copy and images | One provider and one key cover both text and images |
| **SQLite** (better-sqlite3) | Users, brands, campaigns, credits | One server and few writes, so there is no database server to run. WAL mode lets reads continue during a write |
| **Cloudinary** | Stores generated images | Keeps large files out of the database and serves them by URL |
| **Dodo Payments** | Checkout for credits | Hosted checkout, so card details never reach this server |
| **JWT, bcrypt** | Accounts | Sessions need no storage, and passwords are stored as hashes |

## Decisions worth explaining

- **The crawl runs in the background.** Reading ten pages takes too long for one request. The API answers at once with a job ID, and the app checks its progress.
- **Images are generated without text.** The copy is placed on top by the app. It stays sharp and editable, and changing a headline doesn't need a new image.
- **A payment counts once.** Payment providers can send the same webhook twice, so each payment ID is recorded and repeats are ignored. The signature is checked against the raw request body before anything else happens.
- **Users can bring their own Gemini key.** It stays in their browser and goes along with each request. The server does not store it.
- **Demo mode is not a fallback for errors.** Simulated answers appear only when there is no key at all, and they are marked as demo. A rejected key shows an error.
- **The crawler only opens public addresses.** It visits whatever users type, so all its traffic goes through a small proxy that refuses private networks.
- **Suggestions are saved.** Opening the dashboard again doesn't call the model again.

## Limits

- Crawls run inside the API process without a queue. A restart during a crawl loses it.
- SQLite ties the app to one server. More servers would need a shared database such as Postgres.
- Instagram often asks visitors to log in. Then the analysis fails unless the server has the cookies of a signed-in account.
- No ad account is connected, so the numbers on the metrics page are sample data.
- The layout is made for desktop screens.
- Some sites block automated browsers, so their brand DNA has less detail.

## Run it locally

You need Node.js 22 or later. No keys are needed: without them the app runs in demo mode.

Start the API on port 4000:

```sh
cd backend
npm install
npx playwright install chromium
cp .env.example .env
npm run dev
```

In a second terminal, start the app on port 3000:

```sh
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

New accounts start with no credits. With `ENABLE_DEMO_PAYMENTS=true`, as in the example file, you can add some on the Credits page for free.

### What works without keys

| Service | With a key | Without |
|---|---|---|
| Gemini | Real analysis, copy and images. Set `GEMINI_API_KEY`, or add your own key in Settings, Integrations | Simulated answers based on the crawled site, marked as demo. The crawl, colours and fonts are always real |
| Instagram | Reads the public profile | Posts simulated from the website's images |
| Cloudinary | Stores images | Images are saved on the server's disk |
| Dodo Payments | Real checkout | Buying is off, or simulated with `ENABLE_DEMO_PAYMENTS=true` |

## Deploy

**API on Render.** [render.yaml](render.yaml) describes the service. Create a blueprint from this repository and fill in `CORS_ORIGIN` with the address of the frontend.

- It runs in Docker, because the crawler needs Chromium and its system libraries.
- SQLite and saved images need a persistent disk, which Render offers on paid plans only. Without a disk, all accounts and campaigns are lost on every deploy or restart.
- A crawl of a small test site used about 560 MB for the API and Chromium together. It also finished within a 512 MB limit, but larger sites need more, so the blueprint asks for a 2 GB plan.
- For Dodo, point the webhook to `/api/webhooks/dodo`.

**Frontend on Vercel.** Set the root directory to `frontend` and `NEXT_PUBLIC_API_BASE` to the address of the API before the build.

## More

- [Backend notes](backend/README.md)
- [Database schema](backend/DATABASE_SCHEMA.md)
