---
version: 1
slug: "frontend-src-app-page-js"
primary_target: "frontend/src/app/page.js"
related_targets: ["frontend/src/app/dashboard/layout.js","frontend/src/app/dashboard/campaign/[id]/page.js"]
---

# Landing page and dashboard shell with campaign page

- Scope: `/`, `dashboard/layout.js`, `dashboard/campaign/[id]`. Other pages follow later and keep the old look inside a `.legacy` scope until then.
- Mode: landing Persuade, app Operate. Audience: small brands and marketers; portfolio reviewers equally.
- Constraints: behaviour, routes, nav items, labels and copy unchanged. Creatives stay labelled as demo when they are.
- Proof: a real brand strip, palette, fonts, campaign and ads for the fictional Northwind Coffee.

## Direction contract

- **THESIS:** A record sleeve for one brand: a quiet page, one large two-tone picture and one slim band in the customer's own colour. Refuses the centred hero over three icon cards and the dark glowing AI tool.
- **OWN-WORLD:** Cool grey paper `#edeeec`, app surface `#f5f6f4`, rail `#e5e7e3`, dark green-black ink `#252b26`, square corners, Schibsted Grotesk 400 to 600. The only other hue is the band, taken from the brand palette and softened by `lib/brandColor.js`. Ads bring their own colour.
- **STORY:** AdOpt reads your brand, writes a campaign in its voice and makes the ads. The visitor sees all three for one brand and presses "Get started".
- **FIRST VIEWPORT:** Name and tagline left at 36% of the width with "Get started" under them; coffee picture full bleed right, 524 of 900 px high; 64 px band below on the full width; then Brand DNA, Campaign and Creatives on the same column lines. In the app, creatives hang directly from the band at their true ratios.
- **FORM:** Record sleeve, sketch `sleeve`. seed: none (pinned): "Record sleeve (Recommended)".
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"

## Open decisions
- DESIGN.md is written once every page has moved to this look.
