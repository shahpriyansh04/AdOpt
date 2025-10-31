import { Router } from "express";
import fetch from "node-fetch";

const router = Router();

router.get("/proxy-image", async (req, res) => {
    const url = req.query.url;
    if (!url) return res.status(400).json({ error: "Missing url" });
    try {
        const headers = {};
        if (process.env.N8N_API_KEY) headers["X-N8N-API-KEY"] = process.env.N8N_API_KEY;
        let resp = await fetch(url, { headers });
        if (!resp.ok) {
            // Fallback: if URL is a non-public filesystem reference, try fetching by execution id
            const execMatch = url.match(/executions\/(\d+)/);
            if (execMatch && process.env.N8N_API_KEY) {
                const execId = execMatch[1];
                const execUrl = `${new URL(url).origin}/rest/executions/${execId}?includeData=true`;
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
        }
        const ct = resp.headers.get("content-type") || "application/octet-stream";
        res.status(resp.status);
        res.setHeader("Content-Type", ct);
        resp.body.pipe(res);
    } catch (e) {
        res.status(500).json({ error: e?.message || "Proxy failed" });
    }
});

export default router;


