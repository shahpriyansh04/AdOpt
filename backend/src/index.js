import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import authRoutes from "./routes/auth.js";
import adsRoutes from "./routes/ads.js";
import proxyRoutes from "./routes/proxy.js";
import { initDb } from "./lib/db.js";

const app = express();

app.use(helmet());
app.use(express.json({ limit: "5mb" }));
app.use(cors({ origin: process.env.CORS_ORIGIN?.split(",") || ["http://localhost:3000"], credentials: true }));
app.use(morgan("dev"));

app.get("/api/health", (req, res) => res.json({ ok: true }));
app.use("/api/auth", authRoutes);
app.use("/api/ads", adsRoutes);
app.use("/api", proxyRoutes);

const port = process.env.PORT || 4000;

initDb();

app.listen(port, () => {
    console.log(`Backend listening on http://localhost:${port}`);
});


