"use client";

import { useMemo, useState } from "react";
const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:4000";

export default function NewAdPage() {
    const [productName, setProductName] = useState("");
    const [aboutProduct, setAboutProduct] = useState("");
    const [mainMessage, setMainMessage] = useState("");
    const [includeCta, setIncludeCta] = useState("No");
    const [tone, setTone] = useState("Professional");
    const [ctaText, setCtaText] = useState("");
    const [files, setFiles] = useState([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState("");
    const [result, setResult] = useState(null);

    const previews = useMemo(() => {
        return files.map((file) => ({
            name: file.name,
            url: URL.createObjectURL(file),
        }));
    }, [files]);

    function onFileChange(e) {
        const list = Array.from(e.target.files || []);
        setFiles(list);
    }

    async function onSubmit(e) {
        e.preventDefault();
        setSubmitError("");
        setIsSubmitting(true);
        setResult(null);

        // Backend expects form-shaped payload; brand can be overridden server-side if needed
        const payload = {
            productName,
            aboutProduct,
            mainMessage,
            tone,
            includeCta: includeCta === "Yes",
            ctaText: includeCta === "Yes" ? ctaText : null,
            images: files.map((f) => ({ name: f.name, size: f.size, type: f.type })),
            brand: "Playstation",
        };

        try {
            const res = await fetch(`${API_BASE}/api/ads/create`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(payload),
            });
            const text = await res.text();
            let data = null;
            try {
                data = text ? JSON.parse(text) : null;
            } catch (_) {
                data = { raw: text };
            }
            if (!res.ok) {
                throw new Error((data && (data.error || data.message)) || "Failed to generate ad");
            }
            setResult(data);
        } catch (err) {
            setSubmitError(err?.message || "Unexpected error");
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <div className="w-full min-h-[calc(100vh-0px)]">
            <div className="relative overflow-hidden rounded-xl border bg-card p-6">
                <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-gradient-to-tr from-chart-2/30 to-chart-5/30 blur-2xl" />
                <h1 className="text-2xl font-semibold tracking-tight">Create ad</h1>
                <p className="mt-2 text-sm text-muted-foreground">
                    Provide details to generate an ad creative.
                </p>
            </div>

            <div className="mt-6 grid gap-6 lg:grid-cols-2 lg:items-start">
                <form onSubmit={onSubmit} className="space-y-6">
                    <div>
                        <label className="block text-sm font-medium">Product name</label>
                        <input
                            type="text"
                            value={productName}
                            onChange={(e) => setProductName(e.target.value)}
                            placeholder="e.g., SuperWidget Pro"
                            className="mt-2 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2"
                            required
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium">About product</label>
                        <textarea
                            value={aboutProduct}
                            onChange={(e) => setAboutProduct(e.target.value)}
                            placeholder="Briefly describe the product, audience, differentiators..."
                            className="mt-2 min-h-28 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2"
                            required
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium">
                            What’s the main message or offer you want to highlight?
                        </label>
                        <input
                            type="text"
                            value={mainMessage}
                            onChange={(e) => setMainMessage(e.target.value)}
                            placeholder="e.g., 50% off on first order / Book your free trial today"
                            className="mt-2 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2"
                            required
                        />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                            <label className="block text-sm font-medium">Describe the tone or vibe of your ad</label>
                            <select
                                value={tone}
                                onChange={(e) => setTone(e.target.value)}
                                className="mt-2 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2"
                            >
                                <option>Professional</option>
                                <option>Playful</option>
                                <option>Bold</option>
                                <option>Minimal</option>
                                <option>Informative</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium">
                                Would you like the creative to include a call-to-action (CTA)?
                            </label>
                            <select
                                value={includeCta}
                                onChange={(e) => setIncludeCta(e.target.value)}
                                className="mt-2 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2"
                            >
                                <option>Yes</option>
                                <option>No</option>
                            </select>
                        </div>
                        {includeCta === "Yes" && (
                            <div>
                                <label className="block text-sm font-medium">CTA text</label>
                                <input
                                    type="text"
                                    value={ctaText}
                                    onChange={(e) => setCtaText(e.target.value)}
                                    placeholder="e.g., Shop now / Sign up / Get started"
                                    className="mt-2 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2"
                                />
                            </div>
                        )}
                    </div>

                    <div className="rounded-lg border p-4">
                        <label className="block text-sm font-medium">Product image(s) upload</label>
                        <input
                            type="file"
                            accept="image/*"
                            multiple
                            onChange={onFileChange}
                            className="mt-2 block w-full text-sm file:mr-4 file:rounded-md file:border-0 file:bg-secondary file:px-3 file:py-2 file:text-sm file:font-medium file:text-foreground hover:file:opacity-90"
                        />
                        {previews.length > 0 && (
                            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                                {previews.map((p) => (
                                    <div key={p.name} className="overflow-hidden rounded-md border">
                                        <img src={p.url} alt={p.name} className="aspect-video w-full object-cover" />
                                        <div className="truncate px-2 py-1 text-xs text-muted-foreground">{p.name}</div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {submitError && (
                        <div className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                            {submitError}
                        </div>
                    )}

                    <div className="pt-2">
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="inline-flex items-center justify-center rounded-md bg-gradient-to-r from-chart-4 to-chart-1 px-5 py-2.5 text-sm font-medium text-primary-foreground shadow hover:opacity-90 disabled:opacity-60"
                        >
                            {isSubmitting ? "Generating..." : "Create ad"}
                        </button>
                    </div>
                </form>

                <div className="rounded-xl border bg-card p-4 h-full min-h-[50vh] lg:min-h-[calc(100vh-14rem)] overflow-auto">
                    <div className="text-sm font-medium">Generated Ad</div>
                    <div className="mt-2 min-h-40 rounded-md border bg-background p-3 text-sm">
                        {isSubmitting && (
                            <div className="text-muted-foreground">Generating your ad content...</div>
                        )}
                        {!isSubmitting && !result && !submitError && (
                            <div className="text-muted-foreground">Results will appear here.</div>
                        )}
                        {!isSubmitting && result && (
                            <AdResultView data={result} />
                        )}
                    </div>
                    {!isSubmitting && result?.id && (
                        <div className="mt-4 flex justify-end">
                            <a
                                href={`/dashboard/post-creative?id=${encodeURIComponent(result.id)}`}
                                className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
                            >
                                Good, Next
                            </a>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

function AdResultView({ data }) {
    // Try to render common fields if present, otherwise show pretty JSON.
    const hasKnown = data && (data.headline || data.title || data.copy || data.description || data.cta || data.imageUrl);
    if (hasKnown) {
        return (
            <div className="space-y-2">
                {data.headline && <div><span className="font-semibold">Headline: </span>{data.headline}</div>}
                {data.title && <div><span className="font-semibold">Title: </span>{data.title}</div>}
                {data.copy && <div><span className="font-semibold">Copy: </span>{data.copy}</div>}
                {data.description && <div><span className="font-semibold">Description: </span>{data.description}</div>}
                {data.cta && <div><span className="font-semibold">CTA: </span>{data.cta}</div>}
                {data.imageUrl && (
                    <div className="pt-2">
                        <div className="text-sm font-semibold mb-1">Image</div>
                        <img
                            src={`${API_BASE}/api/proxy-image?url=${encodeURIComponent(data.imageUrl)}`}
                            alt={data.headline || data.title || "Generated Ad Image"}
                            className="max-h-72 w-full rounded-md object-contain border"
                        />
                    </div>
                )}
            </div>
        );
    }
    return (
        <pre className="whitespace-pre-wrap break-words text-xs">
            {JSON.stringify(data, null, 2)}
        </pre>
    );
}


