"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:4000";

export default function PostCreativePage() {
    const search = useSearchParams();
    const id = search.get("id");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [ad, setAd] = useState(null);
    const [budget, setBudget] = useState("");
    const [optimizeFor, setOptimizeFor] = useState("ROAS");
    const [projections, setProjections] = useState("Yes");
    const [autoRecommend, setAutoRecommend] = useState("Yes");
    const [reportFrequency, setReportFrequency] = useState("Weekly");

    function onSubmit(e) {
        e.preventDefault();
        const payload = {
            budget: budget ? Number(budget) : null,
            optimizeFor,
            projections: projections === "Yes",
            autoRecommend: autoRecommend === "Yes",
            reportFrequency,
            adId: ad?.id,
        };
        console.log("Post-creative payload:", payload);
        alert("Preferences captured. We can wire this to backend next.");
    }

    useEffect(() => {
        let ignore = false;
        async function fetchAd() {
            if (!id) {
                setError("Missing ad id");
                setLoading(false);
                return;
            }
            setLoading(true);
            setError("");
            try {
                const res = await fetch(`${API_BASE}/api/ads/${encodeURIComponent(id)}`, { cache: "no-store" });
                const data = await res.json();
                if (!res.ok) throw new Error(data?.error || "Failed to fetch ad");
                if (!ignore) setAd(data);
            } catch (e) {
                if (!ignore) setError(e?.message || "Unexpected error");
            } finally {
                if (!ignore) setLoading(false);
            }
        }
        fetchAd();
        return () => { ignore = true; };
    }, [id]);

    return (
        <div className="w-full">
            <div className="mb-6">
                <h1 className="text-3xl font-semibold tracking-tight">Post-creative</h1>
                <p className="mt-2 text-sm text-muted-foreground">Review your generated ad.</p>
            </div>

            {loading && <div className="text-sm text-muted-foreground">Loading ad...</div>}
            {!loading && error && (
                <div className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</div>
            )}
            {!loading && ad && (
                <div className="grid gap-6 lg:grid-cols-2">
                    {/* Left: Preferences form */}
                    <div className="space-y-3">
                        <div className="rounded-xl border bg-card p-4">
                            <div className="text-sm font-semibold">Campaign preferences</div>
                            <form onSubmit={onSubmit} className="mt-3 space-y-5">
                                <div>
                                    <label className="block text-sm font-medium">What’s your estimated monthly ad budget?</label>
                                    <input
                                        type="number"
                                        min="0"
                                        step="1"
                                        value={budget}
                                        onChange={(e) => setBudget(e.target.value)}
                                        placeholder="e.g., 5000"
                                        className="mt-2 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium">Which metric do you want to optimize for initially?</label>
                                    <select
                                        value={optimizeFor}
                                        onChange={(e) => setOptimizeFor(e.target.value)}
                                        className="mt-2 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2"
                                    >
                                        <option>ROAS</option>
                                        <option>CAC</option>
                                        <option>Remarketing</option>
                                        <option>Discovery</option>
                                    </select>
                                </div>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div>
                                        <label className="block text-sm font-medium">Would you like to see performance projections?</label>
                                        <select
                                            value={projections}
                                            onChange={(e) => setProjections(e.target.value)}
                                            className="mt-2 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2"
                                        >
                                            <option>Yes</option>
                                            <option>No</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium">Auto-recommend top 3 ad types?</label>
                                        <select
                                            value={autoRecommend}
                                            onChange={(e) => setAutoRecommend(e.target.value)}
                                            className="mt-2 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2"
                                        >
                                            <option>Yes</option>
                                            <option>No</option>
                                        </select>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium">How frequently would you like performance reports?</label>
                                    <select
                                        value={reportFrequency}
                                        onChange={(e) => setReportFrequency(e.target.value)}
                                        className="mt-2 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2"
                                    >
                                        <option>Weekly</option>
                                        <option>Biweekly</option>
                                        <option>Monthly</option>
                                    </select>
                                </div>

                                <div className="pt-1">
                                    <button
                                        type="submit"
                                        className="inline-flex items-center justify-center rounded-md bg-gradient-to-r from-chart-4 to-chart-1 px-5 py-2.5 text-sm font-medium text-primary-foreground shadow hover:opacity-90"
                                    >
                                        Continue
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>

                    {/* Right: Ad information (image + copy + meta) */}
                    <div className="space-y-3">
                        <div className="rounded-xl border bg-card p-3">
                            <div className="text-sm font-semibold mb-2">Image</div>
                            {ad.imageUrl ? (
                                <img
                                    src={`${API_BASE}/api/ads/${ad.id}/image`}
                                    alt={ad.headline || "Ad image"}
                                    className="max-h-[60vh] w-full rounded-md object-contain border"
                                />
                            ) : (
                                <div className="text-sm text-muted-foreground">No image available</div>
                            )}
                        </div>
                        <div className="rounded-xl border bg-card p-4">
                            <div className="text-sm font-semibold">Copy</div>
                            <div className="mt-2 space-y-2 text-sm">
                                <div><span className="font-semibold">Headline: </span>{ad.headline || "-"}</div>
                                <div><span className="font-semibold">Body: </span>{ad.body || "-"}</div>
                                <div><span className="font-semibold">CTA: </span>{ad.cta || "-"}</div>
                            </div>
                        </div>
                        <div className="rounded-xl border bg-card p-4">
                            <div className="text-sm font-semibold">Meta</div>
                            <div className="mt-2 space-y-1 text-sm text-muted-foreground">
                                <div>Brand: {ad.brand || "-"}</div>
                                <div>Product: {ad.product || "-"}</div>
                                <div>Tone: {ad.tone || "-"}</div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}


