# The crawler needs Chromium and its system libraries. Render's native Node
# environment cannot install those (no root), so the backend runs from the
# Playwright image. Keep this version equal to "playwright" in package.json.
FROM mcr.microsoft.com/playwright:v1.63.0-noble

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY src ./src

ENV NODE_ENV=production
CMD ["node", "src/index.js"]
