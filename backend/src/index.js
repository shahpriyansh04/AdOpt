import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import authRoutes from "./routes/auth.js";
import adsRoutes from "./routes/ads.js";
import proxyRoutes from "./routes/proxy.js";
import onboardingRoutes from "./routes/onboarding.js";
import paymentsRoutes from "./routes/payments.js";
import webhooksRoutes from "./routes/webhooks.js";
import campaignsRoutes from "./routes/campaigns.js";
import { initDb } from "./lib/db.js";

const app = express();

app.use(helmet());

// Webhook route needs raw body for signature verification - register before json middleware
app.use("/api/webhooks", express.raw({ type: "application/json" }), webhooksRoutes);

app.use(express.json({ limit: "5mb" }));
app.use(cors({ origin: process.env.CORS_ORIGIN?.split(",") || ["http://localhost:3000"], credentials: true }));
app.use(morgan("dev"));

app.get("/api/health", (req, res) => res.json({ ok: true }));
app.use("/api/auth", authRoutes);
app.use("/api/ads", adsRoutes);
app.use("/api/payments", paymentsRoutes);
app.use("/api", proxyRoutes);
app.use("/api/v1/onboarding", onboardingRoutes);
app.use("/api/v1/campaigns", campaignsRoutes);

const port = process.env.PORT || 4000;

initDb();

app.listen(port, () => {
    console.log(`Backend listening on http://localhost:${port}`);
});


