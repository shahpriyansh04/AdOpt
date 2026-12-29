import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import authRoutes from "./routes/auth.js";
import proxyRoutes from "./routes/proxy.js";
import onboardingRoutes from "./routes/onboarding.js";
import paymentsRoutes from "./routes/payments.js";
import webhooksRoutes from "./routes/webhooks.js";
import campaignsRoutes from "./routes/campaigns.js";
import { initDb } from "./lib/db.js";
import { AiError, resolveGeminiKey, verifyKey } from "./lib/gemini.js";
import { jwtSecret, requireAuth } from "./middleware/auth.js";
import { uploadsDir } from "./services/storage.js";

jwtSecret(); // stop now if the secret is missing in production

const app = express();

app.use(helmet());

// Webhook route needs raw body for signature verification - register before json middleware
app.use("/api/webhooks", express.raw({ type: "application/json" }), webhooksRoutes);

// Before the body parser, so its errors also carry CORS headers
const origins = (process.env.CORS_ORIGIN || "http://localhost:3000").split(",").map((o) => o.trim().replace(/\/$/, ""));
app.use(cors({ origin: origins, credentials: true, allowedHeaders: ["Content-Type", "Authorization", "X-Gemini-Key"] }));
app.use(express.json({ limit: "5mb" }));
app.use(morgan(process.env.NODE_ENV === "production" ? "tiny" : "dev"));

app.get(["/health", "/api/health"], (req, res) => res.json({ ok: true }));
app.use(
    "/uploads",
    express.static(uploadsDir(), {
        maxAge: "30d",
        immutable: true,
        setHeaders: (res) => res.set("Cross-Origin-Resource-Policy", "cross-origin"),
    })
);

// Which kind of answers this browser will get: from its own key, the server key, or demo mode
app.get("/api/ai/status", (req, res) => {
    res.json({ mode: req.get("x-gemini-key") ? "own-key" : resolveGeminiKey(req) ? "server-key" : "demo" });
});
app.post("/api/ai/verify", requireAuth, async (req, res) => {
    const key = req.get("x-gemini-key")?.trim();
    if (!key) return res.status(400).json({ error: "No key to check" });
    try {
        await verifyKey(key);
        return res.json({ valid: true });
    } catch (err) {
        if (err instanceof AiError) return res.status(err.status).json({ error: err.message, code: err.code });
        throw err;
    }
});

app.use("/api/auth", authRoutes);
app.use("/api/payments", paymentsRoutes);
app.use("/api", proxyRoutes);
app.use("/api/v1/onboarding", onboardingRoutes);
app.use("/api/v1/campaigns", campaignsRoutes);

app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    const status = err.status || 500;
    if (status >= 500) console.error("Unhandled error:", err);
    return res.status(status).json({ error: status >= 500 ? "Internal server error" : "Invalid request" });
});

const port = process.env.PORT || 4000;

initDb();

app.listen(port, "0.0.0.0", () => {
    console.log(`Backend listening on port ${port}`);
});
