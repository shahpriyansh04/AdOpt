"use client";

import { useState, useEffect, useSyncExternalStore } from "react";
import { useRouter, useParams } from "next/navigation";
import Button from "@/components/ui/Button";
import DemoBadge from "@/components/ui/DemoBadge";
import Notice from "@/components/ui/Notice";
import { useBrand } from "@/contexts/BrandContext";
import { apiFetch, assetUrl } from "@/lib/api";
import { useDialog } from "@/lib/useDialog";
import {
  ArrowLeft,
  Plus,
  Coins,
  Loader2,
  Lightbulb,
  Heart,
  Megaphone,
  Type,
  Smartphone,
  Monitor,
  ChevronDown,
  X
} from "lucide-react";

// Angle configuration
const angleConfig = {
  educate: { label: "Educate", icon: Lightbulb },
  inspire: { label: "Inspire", icon: Heart },
  promote: { label: "Promote", icon: Megaphone },
};

// Ad type specifications with display info
const AD_TYPES = {
  instagram: {
    label: "Instagram",
    icon: Smartphone,
    types: [
      { id: "instagram_feed", label: "Feed Post", aspectRatio: "1:1", description: "Square image for feed" },
      { id: "instagram_story", label: "Story", aspectRatio: "9:16", description: "Vertical full-screen" },
      { id: "instagram_reels", label: "Reels", aspectRatio: "9:16", description: "Short-form video" },
    ],
  },
  google: {
    label: "Google Ads",
    icon: Monitor,
    types: [
      { id: "google_display", label: "Display Ad", aspectRatio: "1.91:1", description: "Banner advertisement" },
      { id: "google_search", label: "Search Ad", aspectRatio: null, description: "Text-based search ad" },
      { id: "google_discovery", label: "Discovery Ad", aspectRatio: "1.91:1", description: "Native feed ad" },
    ],
  },
};

const ALL_TYPES = Object.values(AD_TYPES).flatMap((platform) => platform.types);
const aspectOf = (adType) => ALL_TYPES.find((type) => type.id === adType)?.aspectRatio ?? null;

// Column widths of the creatives grid. Wide formats go in the wide last column when it has room.
const COLUMNS = { 1: [1], 2: [1, 1], 3: [316, 316, 408] };
const LAYOUTS = [["(min-width: 1180px)", 3], ["(min-width: 640px)", 2]];

function subscribeToLayout(onChange) {
  const queries = LAYOUTS.map(([query]) => window.matchMedia(query));
  queries.forEach((q) => q.addEventListener("change", onChange));
  return () => queries.forEach((q) => q.removeEventListener("change", onChange));
}
const currentLayout = () => LAYOUTS.find(([query]) => window.matchMedia(query).matches)?.[1] ?? 1;

/**
 * Spreads the creatives, newest first, so the columns end at about the same height.
 * Wide formats go to the wide last column until it runs ahead of the others.
 */
function arrangeInColumns(creatives, widths) {
  const columns = widths.map((width) => ({ width: (width * 316) / widths[0], height: 0, items: [] }));
  const last = columns.at(-1);
  const place = (item, heightAt, isWide) => {
    const shortest = Math.min(...columns.map((c) => c.height));
    const column =
      isWide && last.height - shortest < 400
        ? last
        : columns.reduce((a, b) => (b.height + heightAt(b.width) < a.height + heightAt(a.width) ? b : a));
    column.items.push(item);
    column.height += heightAt(column.width) + 80; // caption and gap
  };
  for (const creative of creatives) {
    const [w, h] = (aspectOf(creative.adType) || "1.7:1").split(":").map(Number);
    place(creative, (width) => (width * h) / w, w > h);
  }
  place(null, () => 188);
  return columns.map((column) => column.items);
}

export default function CampaignDetailPage() {
  const router = useRouter();
  const params = useParams();
  const campaignId = params.id;
  const brand = useBrand();
  const columnCount = useSyncExternalStore(subscribeToLayout, currentLayout, () => 3);

  const [campaign, setCampaign] = useState(null);
  const [creatives, setCreatives] = useState([]);
  const [credits, setCredits] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Modal state
  const [showAddCreative, setShowAddCreative] = useState(false);
  const [selectedPlatform, setSelectedPlatform] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [generateError, setGenerateError] = useState(null);

  // Fetch campaign data and credits
  useEffect(() => {
    const fetchData = async () => {
      const token = localStorage.getItem("authToken");
      if (!token) {
        router.push("/auth/login");
        return;
      }

      try {
        // Fetch campaign and credits in parallel
        const [campaignRes, creditsRes] = await Promise.all([
          apiFetch(`/api/v1/campaigns/${campaignId}`),
          apiFetch("/api/payments/credits"),
        ]);

        if (!campaignRes.ok) {
          if (campaignRes.status === 404) {
            throw new Error("Campaign not found");
          }
          throw new Error("Failed to load campaign");
        }

        const campaignData = await campaignRes.json();
        setCampaign(campaignData.campaign);
        setCreatives(campaignData.creatives || []);
        if (new URLSearchParams(window.location.search).has("add")) {
          setShowAddCreative(true);
          window.history.replaceState(null, "", window.location.pathname);
        }

        if (creditsRes.ok) {
          const creditsData = await creditsRes.json();
          setCredits(creditsData.credits || 0);
        }
      } catch (err) {
        console.error("Error fetching campaign:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [campaignId, router]);

  // Generate creative
  const handleGenerateCreative = async ({ adType, imageMode, imagePrompt, imageVibe }) => {
    const token = localStorage.getItem("authToken");
    if (!token) return;

    if (credits < 1) {
      router.push("/dashboard/credits");
      return;
    }

    setGenerating(true);
    setGenerateError(null);
    try {
      const res = await apiFetch(`/api/v1/campaigns/${campaignId}/creatives`, {
        method: "POST",
        body: JSON.stringify({
          adType,
          imageMode,
          imagePrompt,
          imageVibe,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        if (res.status === 402) {
          router.push("/dashboard/credits");
          return;
        }
        throw new Error(data.error || "Failed to generate creative");
      }

      const data = await res.json();
      setCreatives((prev) => [data.creative, ...prev]);
      setCredits(data.creditsRemaining);
      setShowAddCreative(false);
      setSelectedPlatform(null);
    } catch (err) {
      setGenerateError(err.message);
    } finally {
      setGenerating(false);
    }
  };

  const columnWidths = COLUMNS[columnCount];
  const gridStyle = { gridTemplateColumns: columnWidths.map((w) => `minmax(0, ${w}fr)`).join(" ") };

  if (loading) {
    return <CampaignSkeleton gridStyle={gridStyle} />;
  }

  if (error || !campaign) {
    return (
      <div className="min-h-[70vh] px-6 flex flex-col items-center justify-center text-center">
        <p role="alert" className="text-xl font-medium mb-6">{error || "Campaign not found"}</p>
        <Button variant="outline" onClick={() => router.push("/dashboard")}>
          Back to Dashboard
        </Button>
      </div>
    );
  }

  const angle = angleConfig[campaign.angle];

  return (
    <div className="min-h-[calc(100dvh-4.25rem)] md:min-h-screen flex flex-col">
      {/* Header */}
      <header className="flex items-start md:items-center gap-1 md:gap-0 pl-3 pr-5 md:pl-1.5 md:pr-12 py-6 md:min-h-[136px]">
        <button
          onClick={() => router.push("/dashboard")}
          aria-label="Back"
          className="shrink-0 w-11 h-11 -mt-1 md:mt-0 md:-mr-0.5 inline-flex items-center justify-center text-ink hover:bg-hover transition-colors"
        >
          <ArrowLeft className="w-5 h-5" strokeWidth={1.6} />
        </button>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <h1 className="min-w-0 text-[26px] md:text-[30px] leading-[1.15] font-medium tracking-[-0.028em] [overflow-wrap:anywhere]">{campaign.name}</h1>
            {campaign.isDemo && <DemoBadge>Demo idea</DemoBadge>}
          </div>
          {campaign.description && (
            <p className="mt-1.5 max-w-[72ch] text-[15px] text-ink-soft [overflow-wrap:anywhere]">{campaign.description}</p>
          )}
        </div>
      </header>

      {/* The brand band: the creatives hang from it */}
      <div className="md:sticky md:top-0 z-20 min-h-[52px] py-3.5 px-5 md:px-12 flex flex-wrap items-center gap-x-9 gap-y-1.5 bg-band text-band-ink text-[15px] leading-6 font-medium transition-colors duration-500">
        {brand.name && <span className="max-w-full truncate font-semibold">{brand.name}</span>}
        {angle && (
          <span className="flex items-center gap-[7px]">
            <angle.icon className="w-[17px] h-[17px]" strokeWidth={1.6} />
            {angle.label}
          </span>
        )}
        <span className="basis-full md:hidden" />
        <span className="md:ml-auto flex items-center gap-[7px] tabular-nums">
          <Coins className="w-[17px] h-[17px]" strokeWidth={1.6} />
          <span>{credits} credits</span>
        </span>
        <span className="tabular-nums">{creatives.length} Creative{creatives.length !== 1 ? "s" : ""}</span>
      </div>

      {/* Content */}
      {creatives.length === 0 ? (
        <div className="px-5 md:px-12 pb-12">
          <div className="max-w-[664px] border border-t-0 border-line-strong px-6 py-14 md:px-12 md:py-20">
            <h2 className="text-2xl font-medium tracking-[-0.02em] mb-3">No creatives yet</h2>
            <p className="text-ink-soft mb-8 max-w-[46ch]">
              Start by adding your first creative. Each creative costs 1 credit to generate.
            </p>
            <Button variant="primary" onClick={() => setShowAddCreative(true)}>
              <Plus className="w-[18px] h-[18px]" strokeWidth={1.8} />
              <span>Add Creative</span>
            </Button>
          </div>
        </div>
      ) : (
        <>
          <div
            className="flex-1 grid items-start gap-x-8 px-5 md:px-12"
            style={gridStyle}
          >
            {arrangeInColumns(creatives, columnWidths).map((items, column) => (
              <div key={column} className="grid gap-y-9">
                {items.map((creative) =>
                  creative ? (
                    <CreativeCard key={creative.id} creative={creative} />
                  ) : (
                    <button
                      key="add"
                      type="button"
                      onClick={() => setShowAddCreative(true)}
                      className={`h-[188px] flex flex-col items-center justify-center gap-2 border border-line-strong text-[15.5px] font-medium hover:bg-hover transition-colors ${items.length === 1 ? "border-t-0" : ""}`}
                    >
                      <Plus className="w-6 h-6" strokeWidth={1.4} />
                      Add Creative
                    </button>
                  )
                )}
              </div>
            ))}
          </div>

          {/* Stays in reach while scrolling */}
          <div className="sticky bottom-0 z-10 flex justify-end px-5 md:px-12 pt-8 pb-5 md:pb-11 pointer-events-none">
            <Button variant="primary" className="pointer-events-auto shadow-[0_0_0_2px_var(--surface),0_10px_24px_rgba(30,36,31,0.2)]" onClick={() => setShowAddCreative(true)}>
              <Plus className="w-[18px] h-[18px]" strokeWidth={1.8} />
              <span>Add Creative</span>
            </Button>
          </div>
        </>
      )}

      {/* Add Creative Modal */}
      {showAddCreative && (
        <AddCreativeModal
          onClose={() => {
            setShowAddCreative(false);
            setSelectedPlatform(null);
            setGenerateError(null);
          }}
          selectedPlatform={selectedPlatform}
          setSelectedPlatform={setSelectedPlatform}
          onGenerate={handleGenerateCreative}
          generating={generating}
          error={generateError}
          credits={credits}
        />
      )}
    </div>
  );
}

/** The page's own shapes while it loads. */
function CampaignSkeleton({ gridStyle }) {
  const block = "bg-rail animate-pulse";
  return (
    <div role="status" aria-label="Loading campaign">
      <div className="px-5 md:px-12 min-h-[136px] flex flex-col justify-center gap-3">
        <div className={`${block} h-7 w-full max-w-md`} />
        <div className={`${block} h-4 w-2/3 max-w-xs`} />
      </div>
      <div className="h-[52px] bg-band" />
      <div className="h-[62vh] overflow-hidden grid items-start gap-x-8 px-5 md:px-12" style={gridStyle}>
        <div className={`${block} aspect-[9/16]`} />
        <div className={`${block} aspect-square`} />
        <div className={`${block} aspect-[1.91]`} />
      </div>
    </div>
  );
}

// Creative Card Component
function CreativeCard({ creative }) {
  const router = useRouter();
  const params = useParams();
  const campaignId = params.id;
  const typeLabel = creative.adType.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase());
  const aspect = aspectOf(creative.adType);

  const handleClick = () => {
    router.push(`/dashboard/editor/${creative.id}?campaignId=${campaignId}`);
  };

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`Edit ${typeLabel}`}
      onKeyDown={(e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        handleClick();
      }}
      onClick={handleClick}
      className="group min-w-0 cursor-pointer outline-offset-4"
    >
      {creative.adType === "google_search" ? <SearchAd creative={creative} /> : <PictureAd creative={creative} aspect={aspect} />}
      <div className="mt-3.5 flex items-center justify-between gap-3 text-sm">
        <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <span className="font-semibold underline-offset-4 group-hover:underline">{typeLabel}</span>
          {creative.isDemo && <DemoBadge />}
        </span>
        <span className="shrink-0 text-ink-soft">{aspect || "Text only"}</span>
      </div>
    </div>
  );
}

/** An ad at its real shape: the picture with the copy on a shade that keeps it readable. */
function PictureAd({ creative, aspect }) {
  const [width, height] = (aspect || "1:1").split(":").map(Number);
  const isWide = width > height;
  const showImage = Boolean(creative.imageUrl) && creative.imageVisible;
  const showHeadline = creative.headerVisible && creative.headline;
  const showDescription = creative.descriptionVisible && creative.description;
  const showCta = creative.ctaVisible && creative.ctaText;
  const hasCopy = showHeadline || showDescription || showCta;

  return (
    <div className="@container relative overflow-hidden bg-[#3a443c] text-white" style={{ aspectRatio: `${width} / ${height}` }}>
      {showImage && (
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: `url(${assetUrl(creative.imageUrl)})`,
            filter: `brightness(${0.5 + creative.brightness / 100})`,
          }}
        />
      )}
      {hasCopy && (
        <div
          className={`absolute flex flex-col items-start justify-end ${
            isWide
              ? "inset-y-0 left-0 w-[80%] py-4 pl-4 @min-[380px]:pl-6 @min-[380px]:py-6 pr-20 bg-linear-to-r from-[#1b201c]/80 from-70% to-transparent"
              : "inset-x-0 bottom-0 px-6 pb-6 pt-16 bg-linear-to-t from-[#1b201c]/80 from-60% to-transparent"
          }`}
        >
          {showHeadline && (
            <h3 className={`font-ad font-normal line-clamp-2 [overflow-wrap:anywhere] ${isWide ? "text-[18px] @min-[380px]:text-[23px] leading-[1.15]" : "text-[27px] leading-[1.12]"}`}>
              {creative.headline}
            </h3>
          )}
          {showDescription && (
            <p className={`mt-2 [overflow-wrap:anywhere] ${isWide ? "text-[13px] leading-[1.4] line-clamp-2 @max-[380px]:mt-1" : "text-[14.5px] leading-[1.45] line-clamp-3"}`}>
              {creative.description}
            </p>
          )}
          {showCta && (
            <span className={`max-w-full truncate rounded-[3px] bg-[#f5f4f0] text-[#252b26] font-semibold ${isWide ? "mt-3 @max-[380px]:mt-2 px-3 py-1.5 text-[13px]" : "mt-4 px-4 py-2 text-sm"}`}>
              {creative.ctaText}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

/** Drawn like a search result, so it keeps the look of one. */
function SearchAd({ creative }) {
  const showHeadline = creative.headerVisible && creative.headline;
  const showDescription = creative.descriptionVisible && creative.description;
  const titles = showHeadline ? creative.extraHeadlines || [] : [];
  const texts = showDescription ? [creative.description, ...(creative.extraDescriptions || [])] : [];

  return (
    <div className="min-h-60 flex flex-col justify-center px-7 py-6 bg-white text-[#4a4f55] text-[13px] leading-normal [font-family:Arial,Helvetica,sans-serif] [overflow-wrap:anywhere]">
      <p className="text-xs text-[#33383d]">
        <b>Ad</b> · {creative.displayUrl || "example.com"}
      </p>
      {showHeadline && <h3 className="my-1 text-[17.5px] leading-[1.3] font-normal tracking-normal text-[#2b4a86]">{creative.headline}</h3>}
      {texts.map((text, i) => (
        <p key={i} className={i ? "mt-1.5" : ""}>{text}</p>
      ))}
      {titles.length > 0 && <p className="mt-2 text-[13.5px] text-[#2b4a86]">{titles.join(" · ")}</p>}
    </div>
  );
}

// Add Creative Modal Component
function AddCreativeModal({
  onClose,
  selectedPlatform,
  setSelectedPlatform,
  onGenerate,
  generating,
  error,
  credits
}) {
  const [selectedAdType, setSelectedAdType] = useState(null);
  const [imageMode, setImageMode] = useState("auto"); // "auto" | "custom"
  const [imagePrompt, setImagePrompt] = useState("");
  const [imageVibe, setImageVibe] = useState("playful");
  const dialogRef = useDialog(true, () => !generating && onClose());
  const placement = ALL_TYPES.find((type) => type.id === selectedAdType);

  const handleGenerateClick = () => {
    if (!selectedAdType || generating) return;
    onGenerate({
      adType: selectedAdType,
      imageMode,
      imagePrompt: imageMode === "custom" ? imagePrompt : null,
      imageVibe: imageMode === "custom" ? imageVibe : null,
    });
  };

  const field = "w-full px-3.5 bg-white border border-line-strong text-[15px] placeholder:text-ink-soft";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      <div className="absolute inset-0 bg-[#1e241f]/55 animate-overlay" onClick={generating ? undefined : onClose} />

      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Add creative"
        className="relative w-full max-w-2xl max-h-full flex flex-col bg-raised shadow-[0_24px_60px_rgba(30,36,31,0.28)] outline-none animate-dialog"
      >
        {/* Generating Overlay */}
        {generating && (
          <div role="status" className="absolute inset-0 z-10 px-6 bg-raised flex flex-col items-center justify-center text-center">
            <Loader2 className="w-8 h-8 mb-5 animate-spin" strokeWidth={1.4} />
            <h3 className="text-xl font-medium mb-2">Generating Creative</h3>
            <p className="text-ink-soft max-w-xs">
              Creating your ad copy and generating the image. This may take up to a minute...
            </p>
          </div>
        )}

        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 sm:px-8 pt-6 pb-5 border-b border-line">
          <div>
            <h2 className="text-[22px] leading-tight font-medium tracking-[-0.02em]">Add Creative</h2>
            <p className="text-[15px] text-ink-soft mt-1">
              Select a platform and ad type to generate
            </p>
          </div>
          <button
            onClick={onClose}
            disabled={generating}
            aria-label="Close"
            className="-mr-2.5 -mt-1.5 p-3 text-ink-soft hover:bg-hover hover:text-ink transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <X className="w-5 h-5" strokeWidth={1.6} />
          </button>
        </div>

        <div className="px-6 sm:px-8 py-6 min-h-[340px] overflow-y-auto">
          {/* Step 1: Platform Selection */}
          {!selectedPlatform && (
            <>
              <h3 className="font-semibold mb-3">Choose platform</h3>
              <div className="grid sm:grid-cols-2 gap-4">
                {Object.entries(AD_TYPES).map(([key, platform]) => {
                  const Icon = platform.icon;
                  return (
                    <button
                      key={key}
                      onClick={() => {
                        setSelectedPlatform(key);
                        setSelectedAdType(null);
                        setImageMode("auto");
                      }}
                      className="p-6 border border-line-strong text-left hover:bg-hover transition-colors"
                    >
                      <Icon className="w-7 h-7 mb-6" strokeWidth={1.4} />
                      <span className="block text-lg font-medium">{platform.label}</span>
                      <span className="block text-sm text-ink-soft mt-0.5">
                        {platform.types.length} ad types available
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {selectedPlatform && (
            <button
              onClick={() => {
                setSelectedPlatform(null);
                setSelectedAdType(null);
              }}
              className="-ml-2 -mt-2 mb-3 min-h-10 px-2 inline-flex items-center gap-2 text-sm text-ink-soft hover:text-ink transition-colors"
            >
              <ArrowLeft className="w-4 h-4" strokeWidth={1.6} />
              Back to platforms
            </button>
          )}

          {/* Step 2A: placement selection */}
          {selectedPlatform && !placement && (
            <>
              <h3 className="font-semibold">Choose placement</h3>
              <p className="text-sm text-ink-soft mt-0.5 mb-4">Pick where this creative will run</p>
              <div className="border-t border-line">
                {AD_TYPES[selectedPlatform].types.map((adType) => (
                  <button
                    key={adType.id}
                    type="button"
                    onClick={() => setSelectedAdType(adType.id)}
                    disabled={generating || credits < 1}
                    className="w-full flex items-center gap-4 px-2 py-3.5 border-b border-line text-left hover:bg-hover transition-colors disabled:opacity-55 disabled:cursor-not-allowed"
                  >
                    <PlacementShape aspect={adType.aspectRatio} />
                    <span className="flex-1 min-w-0">
                      <span className="block font-medium">
                        {adType.label}
                        {adType.aspectRatio && <span className="ml-2 text-sm font-normal text-ink-soft">{adType.aspectRatio}</span>}
                      </span>
                      <span className="block text-sm text-ink-soft">{adType.description}</span>
                    </span>
                    <span className="flex items-center gap-1.5 text-sm text-ink-soft whitespace-nowrap">
                      <Coins className="w-4 h-4" strokeWidth={1.6} />
                      1 credit
                    </span>
                  </button>
                ))}
              </div>
              {credits < 1 && <CreditsWarning />}
            </>
          )}

          {/* Step 2B: image mode for the chosen placement */}
          {selectedPlatform && placement && (
            <div className="space-y-5">
              <div className="flex items-center gap-4 pb-5 border-b border-line">
                <PlacementShape aspect={placement.aspectRatio} />
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-normal text-ink-soft">Placement selected</h3>
                  <p className="font-medium">
                    {placement.label}
                    {placement.aspectRatio && <span className="ml-2 text-sm font-normal text-ink-soft">{placement.aspectRatio}</span>}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedAdType(null)}
                  className="min-h-10 text-sm underline underline-offset-4 decoration-line-strong hover:decoration-ink"
                >
                  Change placement
                </button>
              </div>

              {placement.aspectRatio && (
                <div>
                  <div className="flex items-baseline justify-between gap-4 mb-3">
                    <div>
                      <h3 className="font-semibold">Image generation</h3>
                      <p className="text-sm text-ink-soft">Auto vs Custom</p>
                    </div>
                    <span className="hidden md:block text-sm text-ink-soft">Powered by AI</span>
                  </div>

                  <div className="grid sm:inline-grid sm:grid-cols-2 border border-line-strong mb-4">
                    {[["auto", "Auto (brand-led)"], ["custom", "Custom (you direct)"]].map(([mode, label]) => (
                      <button
                        key={mode}
                        type="button"
                        aria-pressed={imageMode === mode}
                        onClick={() => setImageMode(mode)}
                        className={`min-h-10 px-5 text-sm font-medium transition-colors ${imageMode === mode ? "bg-solid text-on-solid" : "hover:bg-hover"}`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {imageMode === "auto" && (
                    <p className="text-sm text-ink-soft max-w-[62ch]">
                      We’ll generate an image automatically based on your brand DNA and
                      campaign details. No extra input needed.
                    </p>
                  )}

                  {imageMode === "custom" && (
                    <div className="space-y-4">
                      <label className="block">
                        <span className="block text-sm font-medium mb-1.5">Image prompt</span>
                        <textarea
                          aria-label="Image prompt"
                          value={imagePrompt}
                          onChange={(e) => setImagePrompt(e.target.value)}
                          placeholder="e.g. Close-up of the product on a soft gradient background with warm cinematic lighting..."
                          className={`${field} py-2.5 min-h-24 resize-none`}
                        />
                      </label>
                      <label className="block">
                        <span className="block text-sm font-medium mb-1.5">Vibe</span>
                        <span className="relative block">
                          <select
                            aria-label="Vibe"
                            value={imageVibe}
                            onChange={(e) => setImageVibe(e.target.value)}
                            className={`${field} h-11 pr-10 appearance-none`}
                          >
                            <option value="playful">Playful & friendly</option>
                            <option value="professional">Professional & polished</option>
                            <option value="bold">Bold & vibrant</option>
                            <option value="minimal">Minimal & clean</option>
                          </select>
                          <ChevronDown className="pointer-events-none absolute right-3 top-3.5 w-4 h-4" strokeWidth={1.6} />
                        </span>
                      </label>
                    </div>
                  )}
                </div>
              )}

              {error && <Notice>{error}</Notice>}
              {credits < 1 && <CreditsWarning />}

              <div className="flex justify-end pt-1">
                <Button onClick={handleGenerateClick} disabled={!selectedAdType || generating || credits < 1}>
                  {generating ? (
                    <>
                      <Loader2 className="w-[18px] h-[18px] animate-spin" />
                      <span>Generating...</span>
                    </>
                  ) : (
                    <>
                      <Plus className="w-[18px] h-[18px]" strokeWidth={1.8} />
                      <span>Generate creative</span>
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function CreditsWarning() {
  return <Notice className="mt-4">You don&apos;t have enough credits. Purchase more to continue.</Notice>;
}

/** The outline of a format, drawn to scale. Search ads are text only. */
function PlacementShape({ aspect }) {
  const [width, height] = (aspect || "1:1").split(":").map(Number);
  const scale = 34 / Math.max(width, height);
  return (
    <span aria-hidden="true" className="w-9 h-9 shrink-0 inline-flex items-center justify-center">
      {aspect ? (
        <span className="border-[1.5px] border-ink bg-band-tint" style={{ width: width * scale, height: height * scale }} />
      ) : (
        <Type className="w-6 h-6" strokeWidth={1.4} />
      )}
    </span>
  );
}
