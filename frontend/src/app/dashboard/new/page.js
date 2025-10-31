"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:4000";

export default function NewAdPage() {
    const router = useRouter();
    const [productName, setProductName] = useState("");
    const [aboutProduct, setAboutProduct] = useState("");
    const [mainMessage, setMainMessage] = useState("");
    const [includeCta, setIncludeCta] = useState("No");
    const [tone, setTone] = useState("Professional");
    const [ctaText, setCtaText] = useState("");
    const [targetAudience, setTargetAudience] = useState("");
    const [files, setFiles] = useState([]);
    const [optimizeFor, setOptimizeFor] = useState("ROAS");
    const [projections, setProjections] = useState("Yes");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState("");
    const [result, setResult] = useState(null);
    const [allAds, setAllAds] = useState([]);
    const [showCarousel, setShowCarousel] = useState(false);
    const [selectedAd, setSelectedAd] = useState(null);
    const [carouselIndex, setCarouselIndex] = useState(0);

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
        setAllAds([]);
        setSelectedAd(null);
        setCarouselIndex(0);

        // Backend expects form-shaped payload; brand can be overridden server-side if needed
        const payload = {
            productName,
            aboutProduct,
            mainMessage,
            tone,
            includeCta: includeCta === "Yes",
            ctaText: includeCta === "Yes" ? ctaText : null,
            targetAudience,
            images: files.map((f) => ({ name: f.name, size: f.size, type: f.type })),
            brand: "Apple",
        };

        try {
            // Call the workflow 7 times in parallel
            const promises = Array.from({ length: 7 }, () =>
                fetch(`${API_BASE}/api/ads/create`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(payload),
                }).then(async (res) => {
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
                    return data;
                }).catch((err) => {
                    // Return error object for failed requests instead of throwing
                    console.error("Ad generation error:", err);
                    return { error: err.message || "Failed to generate ad" };
                })
            );

            const results = await Promise.allSettled(promises);
            let successfulAds = results
                .map((result) => result.status === "fulfilled" ? result.value : null)
                .filter((ad) => ad && !ad.error);

            if (successfulAds.length === 0) {
                setSubmitError("All ad generations failed. Please try again.");
            } else {
                if (successfulAds.length < 7) {
                    setSubmitError(`Generated ${successfulAds.length} out of 7 ads. Some generations may have failed.`);
                }

                // Define the 7 ad types in order of pricing (highest to lowest)
                const adTypes = [
                    "Performance Max",
                    "Search Ads (for competitive keywords)",
                    "Local Services Ads",
                    "App Ads",
                    "Shopping Ads",
                    "Display Ads",
                    "Video Ads"
                ];

                // Assign budgets based on ad type position (higher position = higher budget)
                // Budget range: 1000-5000, with higher priced ad types getting higher budgets
                const budgetRanges = [
                    { min: 4300, max: 5000 }, // Performance Max (highest)
                    { min: 3600, max: 4300 }, // Search Ads
                    { min: 2900, max: 3600 }, // Local Services Ads
                    { min: 2200, max: 2900 }, // App Ads
                    { min: 1500, max: 2200 }, // Shopping Ads
                    { min: 1200, max: 1500 }, // Display Ads
                    { min: 1000, max: 1200 }, // Video Ads (lowest)
                ];

                // Assign ad type and budget based on position, then sort by budget descending
                successfulAds = successfulAds.map((ad, index) => {
                    const adTypeIndex = index % adTypes.length;
                    const adType = adTypes[adTypeIndex];
                    const range = budgetRanges[adTypeIndex];
                    const budget = Math.floor(Math.random() * (range.max - range.min + 1)) + range.min;

                    return {
                        ...ad,
                        budget,
                        adType,
                    };
                }).sort((a, b) => b.budget - a.budget); // Sort by budget descending (maintains ad type pricing order)

                setAllAds(successfulAds);
                setShowCarousel(true);
                setCarouselIndex(0);
            }
        } catch (err) {
            setSubmitError(err?.message || "Unexpected error");
        } finally {
            setIsSubmitting(false);
        }
    }

    function handleSelectAd() {
        if (allAds[carouselIndex]) {
            setSelectedAd(allAds[carouselIndex]);
            setShowCarousel(false);
            setResult(allAds[carouselIndex]);
        }
    }

    function handlePickAnother() {
        setShowCarousel(true);
        setCarouselIndex(0);
    }

    function nextCarousel() {
        setCarouselIndex((prev) => (prev + 1) % allAds.length);
    }

    function prevCarousel() {
        setCarouselIndex((prev) => (prev - 1 + allAds.length) % allAds.length);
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
                            Advertisement Goal
                        </label>
                        <input
                            type="text"
                            value={mainMessage}
                            onChange={(e) => setMainMessage(e.target.value)}
                            placeholder="e.g., Increase brand awareness, Drive sales, Generate leads, Promote new product launch"
                            className="mt-2 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2"
                            required
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium">
                            Who is your target audience?
                        </label>
                        <input
                            type="text"
                            value={targetAudience}
                            onChange={(e) => setTargetAudience(e.target.value)}
                            placeholder="e.g., Young GenZ boys, Professionals aged 25-40, Fitness enthusiasts in urban areas"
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

                    <div className="grid gap-4 sm:grid-cols-2">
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

                <div className="rounded-xl border bg-card p-6 h-full min-h-[50vh] lg:min-h-[calc(100vh-14rem)] overflow-auto">
                    <div className="text-lg font-bold mb-4 bg-gradient-to-r from-chart-4 to-chart-1 bg-clip-text text-transparent">Selected Ad</div>
                    <div className="min-h-40 rounded-lg border-2 bg-background p-6">
                        {isSubmitting && (
                            <CrazyLoader />
                        )}
                        {!isSubmitting && !selectedAd && !submitError && (
                            <div className="text-muted-foreground">Selected ad will appear here.</div>
                        )}
                        {!isSubmitting && selectedAd && (
                            <>
                                <SelectedAdView data={selectedAd} />
                                <div className="mt-6 pt-6 border-t flex justify-between gap-4">
                                    <button
                                        onClick={handlePickAnother}
                                        className="inline-flex items-center justify-center rounded-md bg-secondary px-4 py-2 text-sm font-medium text-foreground hover:opacity-90 transition-all"
                                    >
                                        Pick Another
                                    </button>
                                    <button
                                        onClick={() => {
                                            router.push("/dashboard/google");
                                        }}
                                        className="inline-flex items-center justify-center rounded-md bg-gradient-to-r from-chart-4 to-chart-1 px-6 py-2.5 text-sm font-semibold text-primary-foreground shadow-lg hover:shadow-xl transition-all hover:scale-105 active:scale-95"
                                    >
                                        Proceed with Selected ✨
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </div>

            {/* Carousel Popup */}
            {showCarousel && allAds.length > 0 && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm animate-in fade-in duration-300">
                    <div className="relative w-full h-full max-w-[95vw] max-h-[95vh] bg-card rounded-xl border shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-300">
                        <div className="flex items-center justify-between p-6 border-b bg-gradient-to-r from-chart-2/10 to-chart-5/10">
                            <h2 className="text-2xl font-bold bg-gradient-to-r from-chart-4 to-chart-1 bg-clip-text text-transparent">
                                Select an Ad <span className="text-foreground">({carouselIndex + 1} of {allAds.length})</span>
                            </h2>
                            <button
                                onClick={() => setShowCarousel(false)}
                                className="text-muted-foreground hover:text-foreground text-3xl leading-none transition-all hover:scale-110 hover:rotate-90"
                            >
                                ×
                            </button>
                        </div>

                        <div className="flex-1 flex items-center justify-center overflow-hidden relative p-2">
                            {/* Previous Button */}
                            {allAds.length > 1 && (
                                <button
                                    onClick={prevCarousel}
                                    className="absolute left-6 top-1/2 -translate-y-1/2 z-20 bg-background/95 hover:bg-background border-2 rounded-full p-3 shadow-xl transition-all hover:scale-110 hover:shadow-2xl active:scale-95"
                                    aria-label="Previous ad"
                                >
                                    <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
                                    </svg>
                                </button>
                            )}

                            {/* Carousel Content with Animation */}
                            <div className="w-full h-full flex justify-center items-center overflow-hidden">
                                <div
                                    key={carouselIndex}
                                    className="w-full h-full flex items-center justify-center animate-in fade-in slide-in-from-right-4 duration-500"
                                >
                                    <CarouselAdView data={allAds[carouselIndex]} />
                                </div>
                            </div>

                            {/* Next Button */}
                            {allAds.length > 1 && (
                                <button
                                    onClick={nextCarousel}
                                    className="absolute right-6 top-1/2 -translate-y-1/2 z-20 bg-background/95 hover:bg-background border-2 rounded-full p-3 shadow-xl transition-all hover:scale-110 hover:shadow-2xl active:scale-95"
                                    aria-label="Next ad"
                                >
                                    <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                                    </svg>
                                </button>
                            )}
                        </div>

                        {/* Carousel Indicators */}
                        {allAds.length > 1 && (
                            <div className="flex justify-center gap-3 p-6 border-t bg-gradient-to-r from-chart-2/5 to-chart-5/5">
                                {allAds.map((_, index) => (
                                    <button
                                        key={index}
                                        onClick={() => setCarouselIndex(index)}
                                        className={`h-3 rounded-full transition-all duration-300 ${index === carouselIndex
                                            ? "w-12 bg-gradient-to-r from-chart-4 to-chart-1 shadow-lg scale-110"
                                            : "w-3 bg-muted hover:bg-muted-foreground/50 hover:scale-110"
                                            }`}
                                        aria-label={`Go to ad ${index + 1}`}
                                    />
                                ))}
                            </div>
                        )}

                        {/* Select Button */}
                        <div className="p-6 border-t bg-gradient-to-r from-chart-2/10 to-chart-5/10 flex justify-end">
                            <button
                                onClick={handleSelectAd}
                                className="inline-flex items-center justify-center rounded-md bg-gradient-to-r from-chart-4 to-chart-1 px-8 py-3 text-base font-semibold text-primary-foreground shadow-lg hover:shadow-xl transition-all hover:scale-105 active:scale-95"
                            >
                                Select This Ad ✨
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

function SelectedAdView({ data }) {
    // Enhanced view for selected ad with better styling
    const hasKnown = data && (data.headline || data.title || data.copy || data.description || data.body || data.cta || data.imageUrl);
    if (hasKnown) {
        return (
            <div className="space-y-6">
                {/* Ad Type and Budget */}
                {(data.adType || data.budget) && (
                    <div className="flex items-center gap-3">
                        {data.adType && (
                            <div>
                                <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">Ad Type</div>
                                <div className="inline-flex items-center px-3 py-1 rounded-full bg-gradient-to-r from-chart-4 to-chart-1 text-primary-foreground text-sm font-semibold">
                                    {data.adType}
                                </div>
                            </div>
                        )}
                        {data.budget && (
                            <div>
                                <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">Budget</div>
                                <div className="text-xl font-bold text-foreground">₹{data.budget.toLocaleString()}</div>
                            </div>
                        )}
                    </div>
                )}

                {/* Image - Bigger with rounded corners */}
                {data.imageUrl && (
                    <div className="w-full">
                        <img
                            src={data.imageUrl}
                            alt={data.headline || data.title || "Generated Ad Image"}
                            className="w-full max-h-[500px] object-contain rounded-2xl shadow-xl border-2 border-border/50"
                        />
                    </div>
                )}

                {/* Content */}
                <div className="space-y-4">
                    {data.headline && (
                        <div>
                            <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">Headline</div>
                            <div className="text-xl font-bold text-foreground">{data.headline}</div>
                        </div>
                    )}

                    {data.title && !data.headline && (
                        <div>
                            <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">Title</div>
                            <div className="text-xl font-bold text-foreground">{data.title}</div>
                        </div>
                    )}

                    {(data.body || data.description || data.copy) && (
                        <div>
                            <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Description</div>
                            <div className="text-base text-foreground leading-relaxed">
                                {data.body || data.description || data.copy}
                            </div>
                        </div>
                    )}

                    {data.cta && (
                        <div>
                            <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">Call to Action</div>
                            <div className="text-base text-foreground font-medium">
                                {data.cta}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        );
    }
    return (
        <pre className="whitespace-pre-wrap break-words text-xs">
            {JSON.stringify(data, null, 2)}
        </pre>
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
                            src={data.imageUrl}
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

function CarouselAdView({ data }) {
    // Optimized view for carousel - focuses on image with minimal whitespace
    const hasKnown = data && (data.headline || data.title || data.copy || data.description || data.cta || data.imageUrl);
    if (hasKnown) {
        return (
            <div className="w-full h-full flex flex-col items-center justify-center p-2">
                {/* Ad Type and Budget Badge */}
                {(data.adType || data.budget) && (
                    <div className="flex items-center gap-3 mb-4">
                        {data.adType && (
                            <div className="px-3 py-1 rounded-full bg-gradient-to-r from-chart-4 to-chart-1 text-primary-foreground text-xs font-semibold">
                                {data.adType}
                            </div>
                        )}
                        {data.budget && (
                            <div className="px-3 py-1 rounded-full bg-secondary text-foreground text-xs font-semibold">
                                ₹{data.budget.toLocaleString()}
                            </div>
                        )}
                    </div>
                )}

                {data.imageUrl && (
                    <div className="flex-1 flex items-center justify-center w-full h-full min-h-0">
                        <img
                            src={data.imageUrl}
                            alt={data.headline || data.title || "Generated Ad Image"}
                            className="max-w-full max-h-full w-auto h-auto object-contain rounded-lg shadow-2xl animate-in zoom-in-95 duration-500"
                        />
                    </div>
                )}
                <div className="mt-4 space-y-1 text-center px-4">
                    {data.headline && <div className="text-lg font-bold">{data.headline}</div>}
                    {data.body && <div className="text-sm text-muted-foreground">{data.body}</div>}
                    {data.cta && <div className="text-sm font-semibold text-primary">{data.cta}</div>}
                </div>
            </div>
        );
    }
    return (
        <pre className="whitespace-pre-wrap break-words text-xs">
            {JSON.stringify(data, null, 2)}
        </pre>
    );
}

function CrazyLoader() {
    const particles = Array.from({ length: 12 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        top: Math.random() * 100,
        duration: 3 + Math.random() * 2,
        delay: Math.random() * 2,
    }));

    return (
        <div className="relative flex flex-col items-center justify-center min-h-[400px] space-y-8 overflow-hidden">
            {/* Floating particles */}
            {particles.map((particle) => (
                <div
                    key={particle.id}
                    className="absolute w-2 h-2 rounded-full bg-gradient-to-r from-chart-4 to-chart-1 opacity-60"
                    style={{
                        left: `${particle.left}%`,
                        top: `${particle.top}%`,
                        animation: `float ${particle.duration}s ease-in-out infinite`,
                        animationDelay: `${particle.delay}s`,
                    }}
                />
            ))}

            <div className="relative w-32 h-32 z-10">
                {/* Rotating outer ring */}
                <div className="absolute inset-0 border-8 border-transparent border-t-chart-4 border-r-chart-1 rounded-full animate-spin" style={{ animationDuration: '1s' }}></div>
                {/* Rotating inner ring (reverse) */}
                <div className="absolute inset-4 border-6 border-transparent border-b-chart-5 border-l-chart-2 rounded-full animate-spin" style={{ animationDuration: '0.7s', animationDirection: 'reverse' }}></div>
                {/* Pulsing center */}
                <div className="absolute inset-8 bg-gradient-to-br from-chart-4 to-chart-1 rounded-full animate-pulse"></div>
                {/* Sparkle effects */}
                <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-3 h-3 bg-chart-4 rounded-full animate-ping"></div>
                <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-3 h-3 bg-chart-1 rounded-full animate-ping" style={{ animationDelay: '0.3s' }}></div>
                <div className="absolute left-1/2 -left-2 top-1/2 -translate-y-1/2 w-3 h-3 bg-chart-5 rounded-full animate-ping" style={{ animationDelay: '0.6s' }}></div>
                <div className="absolute left-1/2 -right-2 top-1/2 -translate-y-1/2 w-3 h-3 bg-chart-2 rounded-full animate-ping" style={{ animationDelay: '0.9s' }}></div>
            </div>

            <div className="text-center space-y-2 z-10">
                <h3 className="text-2xl font-bold bg-gradient-to-r from-chart-4 via-chart-1 to-chart-5 bg-clip-text text-transparent animate-pulse">
                    ✨ Generating 7 Amazing Ads... ✨
                </h3>
                <p className="text-sm text-muted-foreground animate-pulse">
                    Our AI is crafting unique variations just for you
                </p>
                <div className="flex justify-center gap-1 pt-2">
                    <div className="w-2 h-2 bg-chart-4 rounded-full animate-bounce" style={{ animationDelay: '0s' }}></div>
                    <div className="w-2 h-2 bg-chart-1 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                    <div className="w-2 h-2 bg-chart-5 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                </div>
            </div>
        </div>
    );
}


