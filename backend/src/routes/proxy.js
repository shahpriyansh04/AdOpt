import { Router } from "express";
import { safeFetch } from "../lib/net.js";

const router = Router();

const MAX_BYTES = 15 * 1024 * 1024;

// Crawled images are shown through here: many sites block hotlinking.
router.get("/proxy-image", async (req, res) => {
    const url = req.query.url;
    if (typeof url !== "string" || !/^https?:\/\//i.test(url)) return res.status(400).json({ error: "Missing url" });
    try {
        const upstream = await safeFetch(url, { size: MAX_BYTES });
        const type = upstream.headers.get("content-type") || "";
        if (!upstream.ok || !type.startsWith("image/")) return res.status(502).json({ error: "Not an image" });
        const body = Buffer.from(await upstream.arrayBuffer());
        res.set({
            "Content-Type": type,
            "Cache-Control": "public, max-age=3600",
            "Cross-Origin-Resource-Policy": "cross-origin",
            // An SVG opened directly must not run scripts on this origin.
            "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
        });
        return res.end(body);
    } catch (e) {
        return res.status(502).json({ error: "Could not load the image" });
    }
});

export default router;
