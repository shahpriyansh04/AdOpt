"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Loader2 } from "lucide-react";
import Button from "@/components/ui/Button";
import DemoBadge from "@/components/ui/DemoBadge";
import { fieldStyle } from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import Notice from "@/components/ui/Notice";
import { Band, PageHeader } from "@/components/ui/Page";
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

  if (authLoading || loading) {
    return (
      <div role="status" aria-label="Loading brand data...">
        <div className="px-5 md:px-12 min-h-[136px] flex items-center">
          <div className="h-8 w-64 bg-rail animate-pulse" />
        </div>
        <div className="h-[52px] bg-band" />
        <div className="px-5 md:px-12 grid lg:grid-cols-2 gap-x-12">
          <div className="aspect-[4/3] bg-rail animate-pulse" />
          <div className="mt-12 h-9 w-2/3 bg-rail animate-pulse" />
        </div>
      </div>
    );
  }

  if (error && !brandData) {
    return (
      <div className="min-h-[70vh] px-6 flex flex-col items-center justify-center text-center">
        <p role="alert" className="max-w-md text-xl font-medium mb-6">{error}</p>
        <Button onClick={() => router.push("/onboarding")}>Start Onboarding</Button>
      </div>
    );
  }

  const website = brandData?.website || {};
  const instagram = brandData?.instagram;
  const overall = brandData?.overall;
  const isDemo = brandData?.isDemo || instagram?.demo;

  const tabs = [
    { id: "overall", label: "Overall DNA", ready: !!overall },
    { id: "website", label: "Website" },
    { id: "instagram", label: "Instagram", ready: !!instagram },
  ];

  return (
    <div className="pb-16">
      <PageHeader
        title="Your Brand DNA"
        description={website.meta?.title ? `Analysis of ${website.meta.title}` : "We've analyzed your brand. Here's what we found."}
      >
        {isDemo && (
          <p className="mt-3 text-sm text-ink-soft">
            <DemoBadge className="mr-2.5">Demo analysis</DemoBadge>
            {activeTab === "website"
              ? "Colors, fonts and images come from your site. The written analysis is simulated."
              : "Instagram posts and the written analysis are simulated from your website."}{" "}
            <Link
              href={getGeminiKey() ? "/onboarding?restart=1" : "/dashboard/settings"}
              className="whitespace-nowrap text-ink font-medium underline underline-offset-4 decoration-line-strong hover:decoration-ink"
            >
              {getGeminiKey() ? "Analyze again with your key" : "Add an API key"}
            </Link>
          </p>
        )}
      </PageHeader>

      <Band className="!py-0 !gap-x-6 md:!gap-x-9">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            aria-pressed={activeTab === tab.id}
            className={`min-h-[52px] flex items-center gap-2 border-y-[3px] border-transparent transition-colors ${
              activeTab === tab.id ? "border-b-band-ink font-semibold" : "hover:border-b-band-ink/35"
            }`}
          >
            {tab.label}
            {tab.ready && <Check className="w-4 h-4" strokeWidth={2} aria-label="ready" />}
          </button>
        ))}
      </Band>

      <div className="px-5 md:px-12">
        {activeTab === "overall" &&
          (overall ? (
            <>
              <Overview
                title="Combined Brand Overview"
                note={overall.sources && "Website + Instagram"}
                tagline={overall.tagline}
                summary={overall.summary}
              />
              <TraitRow>
                <Traits title="Tone of Voice" items={overall.tone} />
                <Traits title="Brand Values" items={overall.values} />
                <Traits title="Brand Aesthetic" items={overall.aesthetic} />
              </TraitRow>
            </>
          ) : (
            <section className="py-12 md:py-16 max-w-[56ch]">
              <h2 className="text-2xl font-medium tracking-[-0.02em]">Overall Brand DNA</h2>
              <p className="mt-3 mb-7 text-ink-soft">
                Connect your Instagram account to generate a comprehensive Brand DNA that combines insights from both your website and social presence.
              </p>
              <Button onClick={() => setActiveTab("instagram")} className="max-sm:px-4">Connect Instagram to Enable</Button>
            </section>
          ))}

        {activeTab === "website" && (
          <>
            <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] gap-x-12">
              <Mosaic images={website.images} total={website.allImages?.length || 0} onShowAll={() => setShowAllImages(true)} />
              {website.summary && <Overview title="Business Overview" tagline={website.tagline} summary={website.summary} narrow />}
            </div>

            <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] gap-x-12 gap-y-10 py-10 md:py-12">
              <section>
                <h2 className="text-lg font-medium mb-4">Color Palette</h2>
                {website.colors?.length ? (
                  <ul className="flex">
                    {website.colors.map((color, i) => (
                      <li key={i} className="flex-1 min-w-0">
                        <span className="block h-20 md:h-24" style={{ backgroundColor: color }} title={color} />
                        <span className="block mt-2 text-xs md:text-[13px] text-ink-soft">{color}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <NotDetected />
                )}
              </section>
              <section>
                <h2 className="text-lg font-medium mb-4">Typography</h2>
                <div className="flex items-center gap-7">
                  <span
                    aria-hidden="true"
                    className="text-[88px] md:text-[104px] leading-[0.92] font-semibold"
                    style={{ fontFamily: [website.typography?.heading && `"${website.typography.heading}"`, "var(--font-ui)"].filter(Boolean).join(", ") }}
                  >
                    Aa
                  </span>
                  <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 items-baseline">
                    <dt className="text-sm text-ink-soft">Heading:</dt>
                    <dd className="text-xl font-medium">{website.typography?.heading || "Not detected"}</dd>
                    <dt className="text-sm text-ink-soft">Body:</dt>
                    <dd className="text-xl font-medium">{website.typography?.body || "Not detected"}</dd>
                  </dl>
                </div>
              </section>
            </div>

            <TraitRow>
              <Traits title="Brand Values" items={website.values} />
              <Traits title="Brand Aesthetic" items={website.aesthetic} />
              <Traits title="Tone of Voice" items={website.tone} />
            </TraitRow>

            {website.pagesCrawled?.length > 0 && (
              <section className="flex flex-wrap items-baseline gap-x-4 gap-y-1 py-5 border-t border-line text-[15px]">
                <h2 className="font-medium">Analysis Details</h2>
                <p className="text-ink-soft">
                  Analyzed {website.pagesCrawled.length} pages • Found {website.allImages?.length || 0} images
                </p>
              </section>
            )}
          </>
        )}

        {activeTab === "instagram" && (
          <>
            <section className="py-8 md:min-h-[128px] flex flex-col md:flex-row md:items-center gap-x-10 gap-y-5 border-b border-line">
              {igStatus === "running" ? (
                <div role="status" className="flex items-center gap-4">
                  <Loader2 className="w-7 h-7 animate-spin" strokeWidth={1.4} />
                  <div>
                    <p className="font-medium">{INSTAGRAM_LOADING_MESSAGES[igLoadingMessage]}</p>
                    <p className="text-sm text-ink-soft">This may take a minute...</p>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex-1">
                    <h2 className="text-lg font-medium">{instagram ? "Instagram Connected" : "Connect Instagram"}</h2>
                    <p className="mt-0.5 text-[15px] text-ink-soft">
                      {instagram
                        ? `@${brandData.instagramUsername} • ${instagram.posts?.length || 0} posts analyzed`
                        : "Add your Instagram to enrich your Brand DNA with social content"}
                    </p>
                    {igError && !instagram && <Notice className="mt-3">{igError}</Notice>}
                  </div>
                  <div className="flex gap-3">
                    <div className="relative flex-1 md:w-64">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-soft">@</span>
                      <input
                        type="text"
                        aria-label="Instagram username"
                        value={instagramUsername}
                        onChange={(e) => setInstagramUsername(e.target.value.replace(/^@/, ""))}
                        placeholder={brandData?.instagramUsername || "username"}
                        className={`${fieldStyle} h-12 !pl-9`}
                      />
                    </div>
                    {instagram ? (
                      <Button variant="outline" onClick={handleConnectInstagram}>
                        {instagramUsername.trim() && instagramUsername.trim() !== brandData.instagramUsername ? "Change" : "Refresh"}
                      </Button>
                    ) : (
                      <Button onClick={handleConnectInstagram} disabled={!instagramUsername.trim()}>Connect</Button>
                    )}
                  </div>
                </>
              )}
            </section>

            {!instagram && igStatus !== "running" && (
              <p className="py-10 text-ink-soft">Enter your Instagram username above to analyze your social presence</p>
            )}

            {instagram && (
              <>
                {instagram.summary && <Overview title="Instagram Brand Overview" tagline={instagram.tagline} summary={instagram.summary} />}

                {instagram.posts?.length > 0 && (
                  <div className="grid lg:grid-cols-[minmax(0,1fr)_260px] gap-x-12 gap-y-9 pb-12">
                    <section>
                      <h2 className="text-lg font-medium mb-4">Recent Posts</h2>
                      <div className="grid grid-cols-3 sm:grid-cols-4 xl:grid-cols-6 gap-1.5">
                        {instagram.posts.slice(0, 12).map((post, i) => (
                          <a
                            key={post.shortcode || i}
                            href={post.url || undefined}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={post.caption ? `Post: ${post.caption.slice(0, 80)}` : `Post ${i + 1}`}
                            className="aspect-square bg-cover bg-center bg-rail hover:opacity-85 transition-opacity"
                            style={{ backgroundImage: post.thumbnail ? `url(${proxiedImage(post.thumbnail)})` : undefined }}
                          />
                        ))}
                      </div>
                    </section>
                    <section>
                      <h2 className="text-lg font-medium mb-1 lg:mb-4">Content Insights</h2>
                      <dl className="text-[15px]">
                        {[
                          ["Posts Analyzed", instagram.posts.length],
                          ["With Captions", instagram.posts.filter((p) => p.caption).length],
                          ["Top Content", instagram.topics?.[0] || "Visual content"],
                        ].map(([label, value]) => (
                          <div key={label} className="flex items-baseline justify-between gap-6 py-3 border-b border-line lg:first:border-t">
                            <dt className="text-ink-soft whitespace-nowrap">{label}</dt>
                            <dd className="font-medium text-right">{value}</dd>
                          </div>
                        ))}
                      </dl>
                    </section>
                  </div>
                )}

                <TraitRow>
                  <Traits title="Instagram Tone" items={instagram.tone} />
                  <Traits title="Instagram Values" items={instagram.values} />
                  {instagram.topics?.length > 0 && <Traits title="Content Topics" items={instagram.topics} />}
                </TraitRow>
              </>
            )}
          </>
        )}
      </div>

      <Modal
        isOpen={showAllImages}
        onClose={() => setShowAllImages(false)}
        title="All Images"
        description={`${website.allImages?.length} images found`}
        className="max-w-4xl"
      >
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
          {website.allImages?.map((img, i) => (
            <button
              key={i}
              aria-label={`Open image ${i + 1}`}
              className="aspect-square bg-cover bg-center bg-rail hover:opacity-85 transition-opacity"
              style={{ backgroundImage: `url(${img})` }}
              onClick={() => {
                window.open(new URL(img).searchParams.get("url"), "_blank", "noopener");
              }}
            />
          ))}
        </div>
      </Modal>
    </div>
  );
}

const NotDetected = () => <p className="text-[15px] text-ink-soft">Not detected</p>;

/** What the brand says about itself, with its tagline as the largest text on the page. */
function Overview({ title, note, tagline, summary, narrow = false }) {
  return (
    <section className={`py-10 md:py-12 ${narrow ? "lg:self-center" : "max-w-[900px]"}`}>
      <h2 className="text-lg font-medium">
        {title}
        {note && <span className="ml-3 text-sm font-normal text-ink-soft">{note}</span>}
      </h2>
      {tagline && (
        <p className="mt-5 text-[30px] md:text-[40px] leading-[1.12] font-medium tracking-[-0.03em] text-balance">&ldquo;{tagline}&rdquo;</p>
      )}
      <p className="mt-5 max-w-[62ch] text-[17px] leading-relaxed text-ink-soft">{summary}</p>
    </section>
  );
}

const TraitRow = ({ children }) => (
  <div className="grid md:grid-cols-3 gap-x-10 gap-y-8 py-9 border-t border-line">{children}</div>
);

/** Traits set as plain words, the way they would be read aloud. */
function Traits({ title, items }) {
  return (
    <section>
      <h2 className="text-sm text-ink-soft mb-2">{title}</h2>
      {items?.length > 0 ? (
        <ul className="text-[22px] leading-[1.35] font-medium tracking-[-0.015em]">
          {items.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
      ) : (
        <NotDetected />
      )}
    </section>
  );
}

/** Four pictures from the website, hanging from the band. */
function Mosaic({ images, total, onShowAll }) {
  if (!images?.length) {
    return <div className="aspect-[4/3] bg-rail flex items-center justify-center text-ink-soft">No images found</div>;
  }
  return (
    <div className="relative">
      <div className="grid grid-cols-2 gap-1.5 bg-surface">
        {images.slice(0, 4).map((img, i) => (
          <div key={i} className="aspect-[4/3] bg-cover bg-center bg-rail" style={{ backgroundImage: `url(${img})` }} />
        ))}
      </div>
      {total > 4 && (
        <button onClick={onShowAll} className="absolute bottom-3 right-3 min-h-10 px-4 bg-raised text-sm font-medium hover:bg-rail transition-colors">
          +{total - 4} more
        </button>
      )}
    </div>
  );
}
