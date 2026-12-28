"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Pill from "@/components/ui/Pill";
import DemoBadge from "@/components/ui/DemoBadge";
import { useAuth } from "@/contexts/AuthContext";
import { apiFetch, getGeminiKey, proxiedImage } from "@/lib/api";

// Loading messages for Instagram scrape
const INSTAGRAM_LOADING_MESSAGES = [
  "Connecting to Instagram...",
  "Fetching recent posts...",
  "Analyzing captions...",
  "Extracting brand insights...",
  "Generating Instagram DNA...",
  "Creating Overall Brand DNA...",
];

export default function BrandDNAView() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading, checkUserStatus } = useAuth();
  const [brandData, setBrandData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showAllImages, setShowAllImages] = useState(false);
  const [instagramUsername, setInstagramUsername] = useState("");
  
  // Instagram scrape state
  const [igStatus, setIgStatus] = useState("idle"); // idle, running, success, failed
  const [igError, setIgError] = useState(null);
  const [igLoadingMessage, setIgLoadingMessage] = useState(0);
  const igPollingRef = useRef(null);
  const igMessageRef = useRef(null);
  
  // Active tab: overall, website, instagram
  const [activeTab, setActiveTab] = useState("overall");
  
  // Store the job ID for polling
  const [currentJobId, setCurrentJobId] = useState(null);

  // Helper to clean font names
  const cleanFont = (fontStr) => {
    if (!fontStr) return null;
    const firstFont = fontStr.split(",")[0].trim().replace(/["']/g, "");
    return firstFont || null;
  };

  // Process raw API data into displayable format
  const processWebsiteDna = (dna, normalizedUrl) => {
    const colors = dna.palette?.dominantColors || [];
    const computedStyles = dna.computed_styles || {};
    const fontHeaders = computedStyles.fontHeaders || computedStyles.fontBody || null;
    const fontBody = computedStyles.fontBody || null;

    const logos = dna.visual_candidates?.logos || [];
    const heroImages = dna.visual_candidates?.heroImages || [];
    const visualAllImages = dna.visual_candidates?.allImages || [];
    const allScrapedImages = dna.all_images || [];

    const allImageUrls = [
      ...logos.map((l) => l.src),
      ...heroImages,
      ...visualAllImages,
      ...allScrapedImages.map((i) => (typeof i === "string" ? i : i.src)),
    ]
      .filter(Boolean)
      .filter((v, i, a) => a.indexOf(v) === i);

    const proxiedImages = allImageUrls.map(proxiedImage);
    const meta = dna.meta || {};

    return {
      colors,
      typography: {
        heading: cleanFont(fontHeaders),
        body: cleanFont(fontBody),
      },
      summary: dna.summary || null,
      tagline: dna.tagline || null,
      tone: dna.tone || null,
      values: dna.values || null,
      aesthetic: dna.aesthetic || null,
      images: proxiedImages.slice(0, 4),
      allImages: proxiedImages,
      meta: {
        title: meta.title || meta.ogTitle || "Your Brand",
        description: meta.description || meta.ogDescription || null,
        logo: logos[0]?.src ? proxiedImage(logos[0].src) : null,
      },
      pagesCrawled: dna.pages_crawled || [],
      url: normalizedUrl,
    };
  };

  // Fetch brand DNA data
  const fetchBrandDna = useCallback(async () => {
    try {
      let jobId = localStorage.getItem("scrapeJobId");

      if (!jobId) {
        const status = await checkUserStatus();
        if (status?.has_data && status.job_id) {
          jobId = status.job_id;
          localStorage.setItem("scrapeJobId", jobId);
        } else {
          setError("No brand data found. Please complete onboarding first.");
          setLoading(false);
          return;
        }
      }

      setCurrentJobId(jobId);

      const res = await apiFetch(`/api/v1/onboarding/status/${jobId}`);

      if (res.status === 401) {
        router.push("/auth/login");
        return;
      }

      if (res.status === 404) {
        localStorage.removeItem("scrapeJobId");
        setError("Brand data not found. Please complete onboarding first.");
        setLoading(false);
        return;
      }

      const data = await res.json();

      if (data.status === "success" && data.brand_dna) {
        const dna = data.brand_dna;
        
        // Process website DNA
        const websiteDna = processWebsiteDna(dna, data.normalized_url);
        
        // Get Instagram DNA if available
        const instagramDna = dna.instagram_dna || null;
        const instagramPosts = dna.instagram_posts || [];
        const instagramStatus = dna.instagram_status || null;
        const instagramUsernameSaved = dna.instagram_username || null;
        
        // Get Overall DNA if available
        const overallDna = dna.overall_dna || null;

        setBrandData({
          website: websiteDna,
          instagram: instagramDna && !instagramDna.error ? {
            ...instagramDna,
            posts: instagramPosts,
            username: instagramUsernameSaved,
          } : null,
          overall: overallDna,
          isDemo: dna.ai_mode === "demo",
          instagramStatus: instagramStatus,
          instagramUsername: instagramUsernameSaved,
        });
        
        // Update Instagram status
        if (instagramStatus === 'running') {
          setIgStatus('running');
        } else if (instagramStatus === 'success' && instagramDna) {
          setIgStatus('success');
          setInstagramUsername(instagramUsernameSaved || '');
        } else if (instagramStatus === 'failed') {
          setIgStatus('failed');
          setIgError(instagramDna?.error || 'Instagram analysis failed');
        }
        
        // Set active tab based on available data
        if (overallDna) {
          setActiveTab("overall");
        } else {
          setActiveTab("website");
        }
        
      } else if (data.status === "failed") {
        setError("Failed to analyze website. Please try again.");
      } else if (data.status === "running" || data.status === "queued") {
        setError("Analysis still in progress. Please wait...");
      }
    } catch (err) {
      console.error("Error fetching brand DNA:", err);
      setError("Failed to load brand data. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [checkUserStatus, router]);

  // Initial load
  useEffect(() => {
    if (authLoading) return;

    if (!isAuthenticated) {
      router.push("/auth/login");
      return;
    }

    fetchBrandDna();
  }, [authLoading, isAuthenticated, router, fetchBrandDna]);

  // Instagram loading message rotation
  useEffect(() => {
    if (igStatus === 'running') {
      igMessageRef.current = setInterval(() => {
        setIgLoadingMessage((prev) => (prev + 1) % INSTAGRAM_LOADING_MESSAGES.length);
      }, 2500);
    } else {
      if (igMessageRef.current) {
        clearInterval(igMessageRef.current);
        igMessageRef.current = null;
      }
    }
    return () => {
      if (igMessageRef.current) {
        clearInterval(igMessageRef.current);
      }
    };
  }, [igStatus]);

  // Poll for Instagram status
  const pollInstagramStatus = useCallback(async () => {
    if (!currentJobId) return;
    
    try {
      const res = await apiFetch(`/api/v1/onboarding/status/${currentJobId}`);
      
      if (!res.ok) return;
      
      const data = await res.json();
      const dna = data.brand_dna;
      
      if (dna?.instagram_status === 'success' && dna?.instagram_dna) {
        // Success! Stop polling and update data
        if (igPollingRef.current) {
          clearInterval(igPollingRef.current);
          igPollingRef.current = null;
        }
        setIgStatus('success');
        
        // Refresh full data
        fetchBrandDna();
        
      } else if (dna?.instagram_status === 'failed') {
        // Failed
        if (igPollingRef.current) {
          clearInterval(igPollingRef.current);
          igPollingRef.current = null;
        }
        setIgStatus('failed');
        setIgError(dna?.instagram_dna?.error || 'Instagram analysis failed');
      }
      // If still running, continue polling
    } catch (err) {
      console.error("Instagram polling error:", err);
    }
  }, [currentJobId, fetchBrandDna]);

  // Also covers a page reload while the analysis is running
  useEffect(() => {
    if (igStatus !== "running" || !currentJobId) return;
    igPollingRef.current = setInterval(pollInstagramStatus, 2000);
    return () => clearInterval(igPollingRef.current);
  }, [igStatus, currentJobId, pollInstagramStatus]);

  // Connect Instagram handler
  const handleConnectInstagram = async () => {
    // Use input username, or fall back to existing connected username for refresh
    const usernameToUse = instagramUsername.trim() || brandData?.instagramUsername;
    
    if (!usernameToUse || !currentJobId) return;
    
    setIgStatus('running');
    setIgError(null);
    setIgLoadingMessage(0);
    
    try {
      const res = await apiFetch("/api/v1/onboarding/instagram", {
        method: 'POST',
        body: JSON.stringify({
          job_id: currentJobId,
          instagram_username: usernameToUse,
        }),
      });
      
      const data = await res.json();
      
      if (!res.ok) {
        setIgStatus('failed');
        setIgError(data.error || 'Failed to start Instagram analysis');
        return;
      }
      
    } catch (err) {
      console.error("Instagram connect error:", err);
      setIgStatus('failed');
      setIgError(err.message || 'Failed to connect to Instagram');
    }
  };

  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      if (igPollingRef.current) {
        clearInterval(igPollingRef.current);
      }
      if (igMessageRef.current) {
        clearInterval(igMessageRef.current);
      }
    };
  }, []);

  // Loading states
  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#0f0d15] flex items-center justify-center">
        <div className="text-white/50">Loading...</div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0f0d15] flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-2 border-[#e8a87c] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-white/50">Loading brand data...</p>
        </div>
      </div>
    );
  }

  if (error && !brandData) {
    return (
      <div className="min-h-screen bg-[#0f0d15] flex items-center justify-center">
        <div className="text-center max-w-md">
          <p className="text-[#e8a87c] mb-4">{error}</p>
          <button
            onClick={() => router.push("/onboarding")}
            className="inline-flex items-center justify-center rounded-2xl px-5 py-3 text-sm font-medium bg-gradient-to-r from-[#e8a87c] to-[#f5c9a8] text-[#0f0d15] hover:opacity-95 transition-opacity"
          >
            Start Onboarding
          </button>
        </div>
      </div>
    );
  }

  // Get active DNA data based on tab
  const getActiveDna = () => {
    if (activeTab === "overall" && brandData?.overall) {
      return {
        summary: brandData.overall.summary,
        tagline: brandData.overall.tagline,
        tone: brandData.overall.tone,
        values: brandData.overall.values,
        aesthetic: brandData.overall.aesthetic,
        sources: brandData.overall.sources,
      };
    } else if (activeTab === "instagram" && brandData?.instagram) {
      return {
        summary: brandData.instagram.summary,
        tagline: brandData.instagram.tagline,
        tone: brandData.instagram.tone,
        values: brandData.instagram.values,
        aesthetic: brandData.instagram.aesthetic,
        topics: brandData.instagram.topics,
        posts: brandData.instagram.posts,
        username: brandData.instagram.username,
      };
    } else {
      return brandData?.website || {};
    }
  };

  const activeDna = getActiveDna();
  const websiteDna = brandData?.website || {};
  const hasInstagram = !!brandData?.instagram;
  const hasOverall = !!brandData?.overall;

  return (
    <div className="min-h-screen bg-[#0f0d15]">
      <div className="max-w-5xl mx-auto px-6 py-12">
        {/* Header */}
        <div
          className="text-center mb-8 opacity-0 animate-fade-in"
          style={{ animationDelay: "0.1s", animationFillMode: "forwards" }}
        >
          <h1 className="text-4xl font-serif text-[#faf6f1] mb-3">Your Brand DNA</h1>
          <p className="text-sm text-white/50">
            {websiteDna?.meta?.title
              ? `Analysis of ${websiteDna.meta.title}`
              : "We've analyzed your brand. Here's what we found."}
          </p>
          {(brandData?.isDemo || brandData?.instagram?.demo) && (
            <p className="mt-4 text-xs text-white/50">
              <DemoBadge className="mr-2">Demo analysis</DemoBadge>
              {activeTab === "website"
                ? "Colors, fonts and images come from your site. The written analysis is simulated."
                : "Instagram posts and the written analysis are simulated from your website."}{" "}
              {getGeminiKey() ? (
                <Link href="/onboarding?restart=1" className="text-[#e8a87c] hover:underline">Analyze again with your key</Link>
              ) : (
                <Link href="/dashboard/settings" className="text-[#e8a87c] hover:underline">Add an API key</Link>
              )}
            </p>
          )}
        </div>

        {/* Tabs */}
        <div
          className="flex justify-center gap-2 mb-8 opacity-0 animate-fade-in"
          style={{ animationDelay: "0.15s", animationFillMode: "forwards" }}
        >
          <button
            onClick={() => setActiveTab("overall")}
            className={`px-5 py-2.5 rounded-xl text-sm font-medium transition-all ${
              activeTab === "overall"
                ? "bg-gradient-to-r from-[#e8a87c] to-[#f5c9a8] text-[#0f0d15]"
                : "bg-white/5 text-white/60 hover:bg-white/10 hover:text-white"
            }`}
          >
            Overall DNA {hasOverall && "✓"}
          </button>
          <button
            onClick={() => setActiveTab("website")}
            className={`px-5 py-2.5 rounded-xl text-sm font-medium transition-all ${
              activeTab === "website"
                ? "bg-gradient-to-r from-[#e8a87c] to-[#f5c9a8] text-[#0f0d15]"
                : "bg-white/5 text-white/60 hover:bg-white/10 hover:text-white"
            }`}
          >
            Website
          </button>
          <button
            onClick={() => setActiveTab("instagram")}
            className={`px-5 py-2.5 rounded-xl text-sm font-medium transition-all ${
              activeTab === "instagram"
                ? "bg-gradient-to-r from-[#e8a87c] to-[#f5c9a8] text-[#0f0d15]"
                : "bg-white/5 text-white/60 hover:bg-white/10 hover:text-white"
            }`}
          >
            Instagram {hasInstagram && "✓"}
          </button>
        </div>

        {/* Tab Content */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 auto-rows-[140px]">
          
          {/* Overall Tab - Show combined DNA or fallback message */}
          {activeTab === "overall" && (
            <>
              {hasOverall ? (
                <>
                  {/* Combined Business Overview */}
                  <div
                    className="col-span-2 md:col-span-4 bg-gradient-to-br from-[#1c1924] to-[#252233] rounded-3xl p-6 opacity-0 animate-fade-in"
                    style={{ animationDelay: "0.2s", animationFillMode: "forwards" }}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-xs font-medium uppercase tracking-[0.08em] text-[#e8a87c]">
                            Combined Brand Overview
                          </span>
                          {activeDna.sources && (
                            <span className="text-[10px] text-white/30 bg-white/5 px-2 py-0.5 rounded-full">
                              Website + Instagram
                            </span>
                          )}
                        </div>
                        {activeDna.tagline && (
                          <h2 className="text-2xl font-serif text-white mb-3">"{activeDna.tagline}"</h2>
                        )}
                        <p className="text-sm text-white/70">{activeDna.summary}</p>
                      </div>
                    </div>
                  </div>

                  {/* Combined Tone */}
                  <div
                    className="col-span-2 bg-[#1c1924] rounded-3xl p-6 opacity-0 animate-fade-in"
                    style={{ animationDelay: "0.25s", animationFillMode: "forwards" }}
                  >
                    <span className="text-xs font-medium uppercase tracking-[0.08em] text-white/50 block mb-4">
                      Tone of Voice
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {activeDna.tone?.length > 0 ? (
                        activeDna.tone.map((t, i) => (
                          <Pill key={i} color={i === 0 ? "lavender" : "coral"}>
                            {t}
                          </Pill>
                        ))
                      ) : (
                        <span className="text-white/30 text-sm">Not detected</span>
                      )}
                    </div>
                  </div>

                  {/* Combined Values */}
                  <div
                    className="col-span-2 bg-[#1c1924] rounded-3xl p-6 opacity-0 animate-fade-in"
                    style={{ animationDelay: "0.3s", animationFillMode: "forwards" }}
                  >
                    <span className="text-xs font-medium uppercase tracking-[0.08em] text-white/50 block mb-4">
                      Brand Values
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {activeDna.values?.length > 0 ? (
                        activeDna.values.map((value, i) => (
                          <Pill key={i} color="amber">
                            {value}
                          </Pill>
                        ))
                      ) : (
                        <span className="text-white/30 text-sm">Not detected</span>
                      )}
                    </div>
                  </div>

                  {/* Combined Aesthetic */}
                  <div
                    className="col-span-2 md:col-span-4 bg-[#1c1924] rounded-3xl p-6 opacity-0 animate-fade-in"
                    style={{ animationDelay: "0.35s", animationFillMode: "forwards" }}
                  >
                    <span className="text-xs font-medium uppercase tracking-[0.08em] text-white/50 block mb-4">
                      Brand Aesthetic
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {activeDna.aesthetic?.length > 0 ? (
                        activeDna.aesthetic.map((adj, i) => (
                          <Pill key={i} color="filled">
                            {adj}
                          </Pill>
                        ))
                      ) : (
                        <span className="text-white/30 text-sm">Not detected</span>
                      )}
                    </div>
                  </div>
                </>
              ) : (
                /* No Overall DNA yet - show prompt */
                <div
                  className="col-span-2 md:col-span-4 bg-gradient-to-br from-[#1c1924] to-[#252233] rounded-3xl p-8 opacity-0 animate-fade-in flex flex-col items-center justify-center text-center"
                  style={{ animationDelay: "0.2s", animationFillMode: "forwards" }}
                >
                  <span className="text-xs font-medium uppercase tracking-[0.08em] text-[#e8a87c] block mb-3">
                    Overall Brand DNA
                  </span>
                  <p className="text-sm text-white/50 mb-4 max-w-md">
                    Connect your Instagram account to generate a comprehensive Brand DNA that combines insights from both your website and social presence.
                  </p>
                  <button
                    onClick={() => setActiveTab("instagram")}
                    className="px-5 py-2.5 rounded-xl text-sm font-medium bg-white/10 text-white hover:bg-white/15 transition-colors"
                  >
                    Connect Instagram to Enable
                  </button>
                </div>
              )}
            </>
          )}

          {/* Website Tab */}
          {activeTab === "website" && (
            <>
              {/* Business Overview */}
              {websiteDna.summary && (
                <div
                  className="col-span-2 md:col-span-4 bg-gradient-to-br from-[#1c1924] to-[#252233] rounded-3xl p-6 opacity-0 animate-fade-in"
                  style={{ animationDelay: "0.2s", animationFillMode: "forwards" }}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <span className="text-xs font-medium uppercase tracking-[0.08em] text-[#e8a87c] block mb-2">
                        Business Overview
                      </span>
                      {websiteDna.tagline && (
                        <h2 className="text-2xl font-serif text-white mb-3">"{websiteDna.tagline}"</h2>
                      )}
                      <p className="text-sm text-white/70">{websiteDna.summary}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Color Palette */}
              <div
                className="col-span-2 bg-[#1c1924] rounded-3xl p-6 opacity-0 animate-fade-in"
                style={{ animationDelay: "0.25s", animationFillMode: "forwards" }}
              >
                <span className="text-xs font-medium uppercase tracking-[0.08em] text-white/50 block mb-4">
                  Color Palette
                </span>
                <div className="flex items-center gap-3">
                  {!websiteDna.colors?.length && <span className="text-white/30 text-sm">Not detected</span>}
                  {websiteDna.colors?.map((color, i) => (
                    <div
                      key={i}
                      className="w-10 h-10 rounded-full shadow-lg transition-transform hover:scale-110 relative group cursor-pointer"
                      style={{ backgroundColor: color }}
                      title={color}
                    >
                      <span className="absolute -bottom-6 left-1/2 -translate-x-1/2 text-[10px] text-white/50 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                        {color}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Typography */}
              <div
                className="col-span-2 row-span-2 bg-[#1c1924] rounded-3xl p-6 opacity-0 animate-fade-in"
                style={{ animationDelay: "0.3s", animationFillMode: "forwards" }}
              >
                <span className="text-xs font-medium uppercase tracking-[0.08em] text-white/50 block mb-4">
                  Typography
                </span>
                <div className="flex flex-col justify-center h-[calc(100%-32px)]">
                  <div
                    className="text-7xl font-bold bg-gradient-to-r from-[#e8a87c] to-[#f5c9a8] bg-clip-text text-transparent mb-4"
                    style={{ fontFamily: websiteDna.typography?.heading || "inherit" }}
                  >
                    Aa
                  </div>
                  <div className="space-y-2 text-sm">
                    <p className="text-white/50">
                      Heading:{" "}
                      <span className="text-white font-medium">
                        {websiteDna.typography?.heading || "Not detected"}
                      </span>
                    </p>
                    <p className="text-white/50">
                      Body:{" "}
                      <span className="text-white font-medium">
                        {websiteDna.typography?.body || "Not detected"}
                      </span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Images Mosaic */}
              <div
                className="col-span-2 row-span-2 bg-[#1c1924] rounded-3xl overflow-hidden opacity-0 animate-fade-in relative"
                style={{ animationDelay: "0.35s", animationFillMode: "forwards" }}
              >
                {websiteDna.images?.length > 0 ? (
                  <>
                    <div className="grid grid-cols-2 grid-rows-2 h-full">
                      {websiteDna.images.slice(0, 4).map((img, i) => (
                        <div
                          key={i}
                          className="bg-cover bg-center bg-[#252233]"
                          style={{ backgroundImage: `url(${img})` }}
                        />
                      ))}
                    </div>
                    {websiteDna.allImages?.length > 4 && (
                      <button
                        onClick={() => setShowAllImages(true)}
                        className="absolute bottom-3 right-3 bg-black/60 hover:bg-black/80 text-white text-xs px-3 py-1.5 rounded-full transition-colors"
                      >
                        +{websiteDna.allImages.length - 4} more
                      </button>
                    )}
                  </>
                ) : (
                  <div className="h-full flex items-center justify-center">
                    <span className="text-white/30">No images found</span>
                  </div>
                )}
              </div>

              {/* Brand Values */}
              <div
                className="col-span-2 bg-[#1c1924] rounded-3xl p-6 opacity-0 animate-fade-in"
                style={{ animationDelay: "0.4s", animationFillMode: "forwards" }}
              >
                <span className="text-xs font-medium uppercase tracking-[0.08em] text-white/50 block mb-4">
                  Brand Values
                </span>
                <div className="flex flex-wrap gap-2">
                  {websiteDna.values?.length > 0 ? (
                    websiteDna.values.map((value, i) => (
                      <Pill key={i} color="amber">
                        {value}
                      </Pill>
                    ))
                  ) : (
                    <span className="text-white/30 text-sm">Not detected</span>
                  )}
                </div>
              </div>

              {/* Brand Aesthetic */}
              <div
                className="col-span-2 bg-[#1c1924] rounded-3xl p-6 opacity-0 animate-fade-in"
                style={{ animationDelay: "0.45s", animationFillMode: "forwards" }}
              >
                <span className="text-xs font-medium uppercase tracking-[0.08em] text-white/50 block mb-4">
                  Brand Aesthetic
                </span>
                <div className="flex flex-wrap gap-2">
                  {websiteDna.aesthetic?.length > 0 ? (
                    websiteDna.aesthetic.map((adj, i) => (
                      <Pill key={i} color="filled">
                        {adj}
                      </Pill>
                    ))
                  ) : (
                    <span className="text-white/30 text-sm">Not detected</span>
                  )}
                </div>
              </div>

              {/* Tone of Voice */}
              <div
                className="col-span-2 bg-[#1c1924] rounded-3xl p-6 opacity-0 animate-fade-in"
                style={{ animationDelay: "0.5s", animationFillMode: "forwards" }}
              >
                <span className="text-xs font-medium uppercase tracking-[0.08em] text-white/50 block mb-4">
                  Tone of Voice
                </span>
                <div className="flex flex-wrap gap-2">
                  {websiteDna.tone?.length > 0 ? (
                    websiteDna.tone.map((t, i) => (
                      <Pill key={i} color={i === 0 ? "lavender" : "coral"}>
                        {t}
                      </Pill>
                    ))
                  ) : (
                    <span className="text-white/30 text-sm">Not detected</span>
                  )}
                </div>
              </div>

              {/* Pages Crawled Info */}
              {websiteDna.pagesCrawled?.length > 0 && (
                <div
                  className="col-span-2 bg-[#1c1924] rounded-3xl p-6 opacity-0 animate-fade-in"
                  style={{ animationDelay: "0.55s", animationFillMode: "forwards" }}
                >
                  <span className="text-xs font-medium uppercase tracking-[0.08em] text-white/50 block mb-4">
                    Analysis Details
                  </span>
                  <p className="text-sm text-white/70">
                    Analyzed {websiteDna.pagesCrawled.length} pages • Found {websiteDna.allImages?.length || 0} images
                  </p>
                </div>
              )}
            </>
          )}

          {/* Instagram Tab */}
          {activeTab === "instagram" && (
            <>
              {/* Instagram Connect Card (always shown at top) */}
              <div
                className="col-span-2 md:col-span-4 bg-gradient-to-br from-[#1c1924] to-[#252233] rounded-3xl p-6 opacity-0 animate-fade-in"
                style={{ animationDelay: "0.2s", animationFillMode: "forwards" }}
              >
                {igStatus === 'running' ? (
                  /* Loading State */
                  <div className="flex flex-col items-center justify-center py-4">
                    <div className="w-10 h-10 border-2 border-[#e8a87c] border-t-transparent rounded-full animate-spin mb-4" />
                    <p className="text-sm text-white/70 mb-2">{INSTAGRAM_LOADING_MESSAGES[igLoadingMessage]}</p>
                    <p className="text-xs text-white/40">This may take a minute...</p>
                  </div>
                ) : hasInstagram ? (
                  /* Connected State */
                  <div className="flex flex-col md:flex-row md:items-center gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-xs font-medium uppercase tracking-[0.08em] text-[#e8a87c]">
                          Instagram Connected
                        </span>
                        <span className="w-2 h-2 rounded-full bg-green-500" />
                      </div>
                      <p className="text-sm text-white/50">
                        @{brandData.instagramUsername} • {brandData.instagram.posts?.length || 0} posts analyzed
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="relative flex-1 md:w-48">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30">@</span>
                        <input
                          type="text"
                          aria-label="Instagram username"
                          value={instagramUsername}
                          onChange={(e) => setInstagramUsername(e.target.value.replace(/^@/, ""))}
                          placeholder={brandData.instagramUsername || "username"}
                          className="w-full bg-white/5 border border-white/10 rounded-xl pl-8 pr-4 py-2.5 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-[#e8a87c]/50 focus:ring-1 focus:ring-[#e8a87c]/25 transition-colors"
                        />
                      </div>
                      <button
                        onClick={handleConnectInstagram}
                        className="shrink-0 px-4 py-2.5 rounded-xl text-sm font-medium bg-white/10 text-white hover:bg-white/15 transition-colors"
                      >
                        {instagramUsername.trim() && instagramUsername.trim() !== brandData.instagramUsername
                          ? "Change"
                          : "Refresh"}
                      </button>
                    </div>
                  </div>
                ) : (
                  /* Connect Form */
                  <div className="flex flex-col md:flex-row md:items-center gap-4">
                    <div className="flex-1">
                      <span className="text-xs font-medium uppercase tracking-[0.08em] text-[#e8a87c] block mb-2">
                        Connect Instagram
                      </span>
                      <p className="text-sm text-white/50">
                        Add your Instagram to enrich your Brand DNA with social content
                      </p>
                      {igError && (
                        <p className="text-xs text-red-400 mt-2">{igError}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="relative flex-1 md:w-64">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30">@</span>
                        <input
                          type="text"
                          aria-label="Instagram username"
                          value={instagramUsername}
                          onChange={(e) => setInstagramUsername(e.target.value.replace(/^@/, ""))}
                          placeholder="username"
                          disabled={igStatus === 'running'}
                          className="w-full bg-white/5 border border-white/10 rounded-xl pl-8 pr-4 py-3 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-[#e8a87c]/50 focus:ring-1 focus:ring-[#e8a87c]/25 transition-colors disabled:opacity-50"
                        />
                      </div>
                      <button
                        onClick={handleConnectInstagram}
                        disabled={!instagramUsername.trim() || igStatus === 'running'}
                        className="shrink-0 px-5 py-3 rounded-xl text-sm font-medium bg-gradient-to-r from-[#e8a87c] to-[#f5c9a8] text-[#0f0d15] hover:opacity-95 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Connect
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Instagram DNA (if available) */}
              {hasInstagram && (
                <>
                  {/* Instagram Summary */}
                  {activeDna.summary && (
                    <div
                      className="col-span-2 md:col-span-4 bg-[#1c1924] rounded-3xl p-6 opacity-0 animate-fade-in"
                      style={{ animationDelay: "0.25s", animationFillMode: "forwards" }}
                    >
                      <span className="text-xs font-medium uppercase tracking-[0.08em] text-white/50 block mb-2">
                        Instagram Brand Overview
                      </span>
                      {activeDna.tagline && (
                        <h2 className="text-xl font-serif text-white mb-3">"{activeDna.tagline}"</h2>
                      )}
                      <p className="text-sm text-white/70">{activeDna.summary}</p>
                    </div>
                  )}

                  {/* Instagram Posts Grid */}
                  {activeDna.posts?.length > 0 && (
                    <div
                      className="col-span-2 md:col-span-4 row-span-2 bg-[#1c1924] rounded-3xl p-6 opacity-0 animate-fade-in overflow-hidden"
                      style={{ animationDelay: "0.3s", animationFillMode: "forwards" }}
                    >
                      <div className="flex gap-6 h-full">
                        {/* 3-Column Posts Grid (Instagram style) */}
                        <div className="flex-1">
                          <span className="text-xs font-medium uppercase tracking-[0.08em] text-white/50 block mb-4">
                            Recent Posts
                          </span>
                          <div className="grid grid-cols-3 gap-1 max-h-[220px] overflow-y-auto">
                            {activeDna.posts.slice(0, 12).map((post, i) => (
                              <a
                                key={post.shortcode || i}
                                href={post.url || undefined}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="aspect-square bg-cover bg-center bg-[#252233] hover:opacity-80 transition-opacity"
                                style={{ backgroundImage: post.thumbnail ? `url(${proxiedImage(post.thumbnail)})` : undefined }}
                              />
                            ))}
                          </div>
                        </div>
                        
                        {/* Post Insights Panel */}
                        <div className="w-48 flex flex-col min-h-0">
                          <span className="text-xs font-medium uppercase tracking-[0.08em] text-white/50 block mb-4 flex-shrink-0">
                            Content Insights
                          </span>
                          <div className="flex-1 flex flex-col gap-3 overflow-y-auto min-h-0">
                            <div className="bg-[#252233] rounded-xl p-4 flex-shrink-0">
                              <div className="text-2xl font-serif text-white/90 mb-1">
                                {activeDna.posts.length}
                              </div>
                              <div className="text-xs text-white/50">Posts Analyzed</div>
                            </div>
                            <div className="bg-[#252233] rounded-xl p-4 flex-shrink-0">
                              <div className="text-2xl font-serif text-white/90 mb-1">
                                {activeDna.posts.filter(p => p.caption).length}
                              </div>
                              <div className="text-xs text-white/50">With Captions</div>
                            </div>
                            <div className="bg-gradient-to-br from-[#c47f50]/20 to-[#e8a87c]/20 rounded-xl p-4 flex-shrink-0 border border-[#e8a87c]/20">
                              <div className="text-xs text-[#e8a87c] mb-2">Top Content</div>
                              <div className="text-sm text-white/70 line-clamp-2">
                                {activeDna.topics?.[0] || "Visual content"}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Instagram Tone */}
                  <div
                    className="col-span-2 bg-[#1c1924] rounded-3xl p-6 opacity-0 animate-fade-in"
                    style={{ animationDelay: "0.35s", animationFillMode: "forwards" }}
                  >
                    <span className="text-xs font-medium uppercase tracking-[0.08em] text-white/50 block mb-4">
                      Instagram Tone
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {activeDna.tone?.length > 0 ? (
                        activeDna.tone.map((t, i) => (
                          <Pill key={i} color={i === 0 ? "lavender" : "coral"}>
                            {t}
                          </Pill>
                        ))
                      ) : (
                        <span className="text-white/30 text-sm">Not detected</span>
                      )}
                    </div>
                  </div>

                  {/* Instagram Values */}
                  <div
                    className="col-span-2 bg-[#1c1924] rounded-3xl p-6 opacity-0 animate-fade-in"
                    style={{ animationDelay: "0.4s", animationFillMode: "forwards" }}
                  >
                    <span className="text-xs font-medium uppercase tracking-[0.08em] text-white/50 block mb-4">
                      Instagram Values
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {activeDna.values?.length > 0 ? (
                        activeDna.values.map((value, i) => (
                          <Pill key={i} color="amber">
                            {value}
                          </Pill>
                        ))
                      ) : (
                        <span className="text-white/30 text-sm">Not detected</span>
                      )}
                    </div>
                  </div>

                  {/* Instagram Topics */}
                  {activeDna.topics?.length > 0 && (
                    <div
                      className="col-span-2 md:col-span-4 bg-[#1c1924] rounded-3xl p-6 opacity-0 animate-fade-in"
                      style={{ animationDelay: "0.45s", animationFillMode: "forwards" }}
                    >
                      <span className="text-xs font-medium uppercase tracking-[0.08em] text-white/50 block mb-4">
                        Content Topics
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {activeDna.topics.map((topic, i) => (
                          <Pill key={i} color="filled">
                            {topic}
                          </Pill>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* No Instagram yet message */}
              {!hasInstagram && igStatus !== 'running' && (
                <div
                  className="col-span-2 md:col-span-4 bg-[#1c1924]/50 rounded-3xl p-8 opacity-0 animate-fade-in flex items-center justify-center"
                  style={{ animationDelay: "0.25s", animationFillMode: "forwards" }}
                >
                  <p className="text-sm text-white/30 text-center">
                    Enter your Instagram username above to analyze your social presence
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* All Images Modal */}
      {showAllImages && (
        <div
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-6"
          onClick={() => setShowAllImages(false)}
        >
          <div
            className="bg-[#1c1924] rounded-3xl max-w-4xl w-full max-h-[80vh] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6 border-b border-white/10 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-serif text-white">All Images</h3>
                <p className="text-xs text-white/50">{websiteDna.allImages?.length} images found</p>
              </div>
              <button
                onClick={() => setShowAllImages(false)}
                aria-label="Close"
                className="text-white/50 hover:text-white text-2xl leading-none"
              >
                ×
              </button>
            </div>
            <div className="p-6 overflow-y-auto max-h-[calc(80vh-80px)]">
              <div className="grid grid-cols-3 md:grid-cols-4 gap-3">
                {websiteDna.allImages?.map((img, i) => (
                  <div
                    key={i}
                    className="aspect-square bg-cover bg-center bg-[#252233] rounded-xl cursor-pointer hover:opacity-80 transition-opacity"
                    style={{ backgroundImage: `url(${img})` }}
                    onClick={() => {
                      window.open(new URL(img).searchParams.get("url"), "_blank", "noopener");
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
