import { Router } from "express";
import fetch from "node-fetch";
import { getDb } from "../lib/db.js";
import { requireAuth } from "../middleware/auth.js";
import { hasCredits, deductCredits, getUserCredits } from "../services/credits.js";

const router = Router();

// Cost per ad generation
const CREDITS_PER_AD = 1;

router.get("/", (req, res) => {
    const db = getDb();
    const ads = db
        .prepare(
            "SELECT id, brand, product, headline, body, cta, image_url, created_at FROM ads ORDER BY id DESC"
        )
        .all();
    res.json({ ads });
});

// Fetch single ad by id
router.get("/:id", (req, res) => {
    const db = getDb();
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return res.status(400).json({ error: "Invalid id" });
    const row = db
        .prepare(
            "SELECT id, brand, product, about_product as aboutProduct, main_message as mainMessage, tone, include_cta as includeCta, cta_text as ctaText, images_json as imagesJson, headline, body, cta, image_url as imageUrl, created_at as createdAt FROM ads WHERE id = ?"
        )
        .get(id);
    if (!row) return res.status(404).json({ error: "Not found" });
    try {
        row.includeCta = !!row.includeCta;
        row.images = row.imagesJson ? JSON.parse(row.imagesJson) : [];
        delete row.imagesJson;
    } catch (_) {
        row.images = [];
        delete row.imagesJson;
    }
    return res.json(row);
});

// Stream stored ad image via server by ad id
router.get("/:id/image", async (req, res) => {
    const db = getDb();
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return res.status(400).json({ error: "Invalid id" });
    const row = db
        .prepare("SELECT image_url, n8n_response_json FROM ads WHERE id = ?")
        .get(id);
    if (!row) return res.status(404).json({ error: "Ad not found" });
    if (!row.image_url && !row.n8n_response_json) return res.status(404).json({ error: "Image not available" });
    try {
        const headers = {};
        if (process.env.N8N_API_KEY) headers["X-N8N-API-KEY"] = process.env.N8N_API_KEY;
        let resp = null;
        if (row.image_url) {
            resp = await fetch(row.image_url, { headers });
        }
        if (!resp || !resp.ok) {
            // If we have base64 in stored response, serve it
            if (row.n8n_response_json) {
                try {
                    const parsed = JSON.parse(row.n8n_response_json);
                    let p = parsed;
                    if (Array.isArray(p)) p = p[0] || {};
                    if (p && p.data) {
                        if (Array.isArray(p.data)) p = p.data[0] || {};
                    }
                    const b64 = p.imageBase64 || p.image_base64 || p.image || null;
                    const mime = p.mimeType || p.mimetype || p.contentType || "image/png";
                    if (b64) {
                        const buf = Buffer.from(b64, "base64");
                        res.setHeader("Content-Type", mime);
                        return res.status(200).end(buf);
                    }
                } catch (_) {
                    // ignore and continue to fallback
                }
            }
            // Fallback to execution fetch and binary extraction
            const execMatch = (row.image_url || "").match(/executions\/(\d+)/);
            if (execMatch && process.env.N8N_API_KEY) {
                const execId = execMatch[1];
                const origin = new URL(row.image_url).origin;
                const execUrl = `${origin}/rest/executions/${execId}?includeData=true`;
                const execResp = await fetch(execUrl, { headers: { "X-N8N-API-KEY": process.env.N8N_API_KEY } });
                if (!execResp.ok) return res.status(execResp.status).json({ error: `Upstream exec fetch ${execResp.status}` });
                const execJson = await execResp.json();
                const runData = execJson?.data?.resultData?.runData || {};
                let binaryEntry = null;
                for (const nodeName of Object.keys(runData)) {
                    const items = runData[nodeName];
                    if (Array.isArray(items)) {
                        for (const item of items) {
                            const bin = item?.data?.binary;
                            if (bin) {
                                const firstKey = Object.keys(bin)[0];
                                if (firstKey && bin[firstKey]?.data) {
                                    binaryEntry = bin[firstKey];
                                    break;
                                }
                            }
                        }
                    }
                    if (binaryEntry) break;
                }
                if (!binaryEntry) return res.status(404).json({ error: "No binary found in execution" });
                const buf = Buffer.from(binaryEntry.data, "base64");
                res.setHeader("Content-Type", binaryEntry.mimeType || "application/octet-stream");
                res.status(200).end(buf);
                return;
            }
            return res.status(resp.status).json({ error: `Upstream error ${resp.status}` });
        }
        const ct = resp.headers.get("content-type") || "application/octet-stream";
        res.setHeader("Content-Type", ct);
        res.status(200);
        resp.body.pipe(res);
    } catch (e) {
        res.status(500).json({ error: e?.message || "Image proxy failed" });
    }
});

router.post("/create", requireAuth, async (req, res) => {
    const db = getDb();
    const userId = req.user.id;

    const {
        productName,
        aboutProduct,
        mainMessage,
        tone,
        includeCta,
        ctaText,
        targetAudience,
        images = [],
        brand,
    } = req.body || {};

    if (!productName || !tone) {
        return res.status(400).json({ error: "productName and tone are required" });
    }

    // Check if user has enough credits
    if (!hasCredits(userId, CREDITS_PER_AD)) {
        const currentCredits = getUserCredits(userId);
        return res.status(402).json({
            error: "Insufficient credits",
            credits_required: CREDITS_PER_AD,
            credits_available: currentCredits,
        });
    }

    const n8nUrl = process.env.N8N_GENERATE_AD_URL;
    if (!n8nUrl) return res.status(500).json({ error: "N8N_GENERATE_AD_URL not configured" });

    const payload = {
        brand: brand || "Playstation",
        product: productName,
        goal: "Increase brand awareness",
        audience: targetAudience || "Young Genz boys",
        tone,
    };

    try {
        const headers = { "Content-Type": "application/json" };
        if (process.env.N8N_API_KEY) headers["X-N8N-API-KEY"] = process.env.N8N_API_KEY;
        const resp = await fetch(n8nUrl, {
            method: "POST",
            headers,
            body: JSON.stringify(payload),
        });
        const text = await resp.text();
        let data = null;
        try {
            data = text ? JSON.parse(text) : null;
        } catch (_) {
            data = { raw: text };
        }
        if (!resp.ok) {
            // Better error message extraction from n8n
            const errorMsg = data?.error || data?.message || data?.raw || text || `n8n call failed with status ${resp.status}`;
            console.error("n8n webhook error:", {
                status: resp.status,
                url: n8nUrl,
                error: errorMsg,
                response: data
            });
            throw new Error(errorMsg);
        }

        // Normalize common n8n response shapes (object, array, nested under data)
        let payloadObj = data;
        if (Array.isArray(data)) {
            payloadObj = data[0] || {};
        } else if (data && Array.isArray(data.data)) {
            payloadObj = data.data[0] || {};
        }
        const headline = payloadObj.headline || payloadObj.title || null;
        const body = payloadObj.body || payloadObj.copy || payloadObj.description || null;
        const cta = payloadObj.cta || null;
        const imageUrl = payloadObj.imageUrl || null;

        const info = db
            .prepare(
                `INSERT INTO ads (user_id, brand, product, about_product, main_message, tone, include_cta, cta_text, target_audience, images_json, headline, body, cta, image_url, n8n_response_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
            )
            .run(
                userId,
                payload.brand,
                productName,
                aboutProduct || null,
                mainMessage || null,
                tone,
                includeCta ? 1 : 0,
                ctaText || null,
                targetAudience || null,
                JSON.stringify(images || []),
                headline,
                body,
                cta,
                imageUrl,
                JSON.stringify(data)
            );

        // Deduct credit after successful ad generation
        const adId = info.lastInsertRowid;
        const remainingCredits = deductCredits(userId, CREDITS_PER_AD, String(adId), "Ad generation");

        return res.status(201).json({
            id: adId,
            headline,
            body,
            cta,
            imageUrl,
            n8n: data,
            credits_remaining: remainingCredits,
        });
    } catch (e) {
        console.error("/api/ads/create error:", e);
        return res.status(500).json({ error: e?.message || "Failed to create ad" });
    }
});

export default router;


