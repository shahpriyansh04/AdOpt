export async function GET(request) {
    const { searchParams } = new URL(request.url);
    const url = searchParams.get("url");
    if (!url) {
        return Response.json({ error: "Missing url" }, { status: 400 });
    }

    try {
        const headers = {};
        if (process.env.N8N_API_KEY) {
            headers["X-N8N-API-KEY"] = process.env.N8N_API_KEY;
        }

        const res = await fetch(url, { headers, cache: "no-store" });
        const contentType = res.headers.get("content-type") || "application/octet-stream";
        const status = res.status;
        const body = await res.arrayBuffer();

        return new Response(body, {
            status,
            headers: {
                "Content-Type": contentType,
                "Cache-Control": "public, max-age=60",
            },
        });
    } catch (err) {
        return Response.json({ error: err?.message || "Proxy failed" }, { status: 500 });
    }
}


