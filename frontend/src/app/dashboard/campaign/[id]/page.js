"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import Button from "@/components/ui/Button";
import PhoneCard from "@/components/ui/PhoneCard";
import Pill from "@/components/ui/Pill";
import DemoBadge from "@/components/ui/DemoBadge";
import Notice from "@/components/ui/Notice";
import { apiFetch, assetUrl } from "@/lib/api";
import {
  ArrowLeft,
  Plus,
  Coins,
  Loader2,
  Lightbulb,
  Heart,
  Megaphone,
  Image as ImageIcon,
  Type,
  Smartphone,
  Monitor,
  X
} from "lucide-react";

// Angle configuration
const angleConfig = {
  educate: { label: "Educate", color: "text-blue-400", bgColor: "bg-blue-400/10", icon: Lightbulb },
  inspire: { label: "Inspire", color: "text-pink-400", bgColor: "bg-pink-400/10", icon: Heart },
  promote: { label: "Promote", color: "text-amber-400", bgColor: "bg-amber-400/10", icon: Megaphone },
};

// Ad type specifications with display info
const AD_TYPES = {
  instagram: {
    label: "Instagram",
    icon: Smartphone,
    color: "from-purple-500 to-pink-500",
    types: [
      { id: "instagram_feed", label: "Feed Post", aspectRatio: "1:1", description: "Square image for feed" },
      { id: "instagram_story", label: "Story", aspectRatio: "9:16", description: "Vertical full-screen" },
      { id: "instagram_reels", label: "Reels", aspectRatio: "9:16", description: "Short-form video" },
    ],
  },
  google: {
    label: "Google Ads",
    icon: Monitor,
    color: "from-blue-500 to-cyan-500",
    types: [
      { id: "google_display", label: "Display Ad", aspectRatio: "1.91:1", description: "Banner advertisement" },
      { id: "google_search", label: "Search Ad", aspectRatio: null, description: "Text-based search ad" },
      { id: "google_discovery", label: "Discovery Ad", aspectRatio: "1.91:1", description: "Native feed ad" },
    ],
  },
};

export default function CampaignDetailPage() {
  const router = useRouter();
  const params = useParams();
  const campaignId = params.id;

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

  // Get angle icon component
  const getAngleIcon = (angle) => {
    const config = angleConfig[angle];
    if (!config) return null;
    const Icon = config.icon;
    return <Icon className={`w-4 h-4 ${config.color}`} />;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0f0d15] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-[#e8a87c] animate-spin" />
      </div>
    );
  }

  if (error || !campaign) {
    return (
      <div className="min-h-screen bg-[#0f0d15] flex items-center justify-center">
        <div className="text-center">
          <p className="text-white/60 mb-4">{error || "Campaign not found"}</p>
          <Button variant="outline" onClick={() => router.push("/dashboard")}>
            Back to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  const config = angleConfig[campaign.angle] || {};

  return (
    <div className="min-h-screen bg-[#0f0d15]">
      {/* Header */}
      <div className="border-b border-white/5 bg-[#171520]/80 backdrop-blur-sm sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.push("/dashboard")}
              className="p-2 rounded-lg hover:bg-white/5 transition-colors text-white/60 hover:text-white"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-serif text-white/90">{campaign.name}</h1>
                {campaign.angle && (
                  <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full ${config.bgColor}`}>
                    {getAngleIcon(campaign.angle)}
                    <span className={`text-xs font-medium ${config.color}`}>{config.label}</span>
                  </div>
                )}
                {campaign.isDemo && <DemoBadge>Demo idea</DemoBadge>}
              </div>
              {campaign.description && (
                <p className="text-sm text-white/50 mt-1">{campaign.description}</p>
              )}
            </div>
          </div>

          {/* Credits & Actions */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-[#1c1924] border border-white/5">
              <Coins className="w-4 h-4 text-[#e8a87c]" />
              <span className="text-white font-medium">{credits}</span>
              <span className="text-white/50 text-sm">credits</span>
            </div>
            <Pill color="glow">{creatives.length} Creative{creatives.length !== 1 ? "s" : ""}</Pill>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="py-12">
        {creatives.length === 0 ? (
          /* Empty State */
          <div className="max-w-2xl mx-auto px-6 text-center">
            <div className="py-20">
              <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-[#1c1924] flex items-center justify-center">
                <ImageIcon className="w-8 h-8 text-white/30" />
              </div>
              <h2 className="text-2xl font-serif text-white mb-3">No creatives yet</h2>
              <p className="text-white/50 mb-8 max-w-md mx-auto">
                Start by adding your first creative. Each creative costs 1 credit to generate.
              </p>
              <Button variant="primary" onClick={() => setShowAddCreative(true)}>
                <Plus className="w-4 h-4" />
                <span>Add Creative</span>
              </Button>
            </div>
          </div>
        ) : (
          /* Creatives Grid */
          <div className="px-6 overflow-x-auto" style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}>
            <div className="flex gap-6 pb-4" style={{ minWidth: "max-content" }}>
              {creatives.map((creative, index) => (
                <div
                  key={creative.id}
                  className="flex-shrink-0 w-64 opacity-0 animate-fade-in"
                  style={{ animationDelay: `${index * 0.1}s`, animationFillMode: "forwards" }}
                >
                  <CreativeCard creative={creative} />
                </div>
              ))}

              {/* Add Creative Ghost Card */}
              <div
                className="flex-shrink-0 w-64 opacity-0 animate-fade-in"
                style={{ animationDelay: `${creatives.length * 0.1}s`, animationFillMode: "forwards" }}
              >
                <PhoneCard isGhost onClick={() => setShowAddCreative(true)} />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Action Bar */}
      {creatives.length > 0 && (
        <div className="fixed bottom-0 left-64 right-0 bg-gradient-to-t from-[#0f0d15] via-[#0f0d15] to-transparent py-8 pointer-events-none">
          <div className="max-w-7xl mx-auto px-6 flex justify-end items-center pointer-events-auto">
            <Button variant="primary" onClick={() => setShowAddCreative(true)}>
              <Plus className="w-4 h-4" />
              <span>Add Creative</span>
            </Button>
          </div>
        </div>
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

// Creative Card Component
function CreativeCard({ creative }) {
  const router = useRouter();
  const params = useParams();
  const campaignId = params.id;
  const platformLabel = creative.platform === "instagram" ? "Instagram" : "Google";
  const typeLabel = creative.adType.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase());
  const isSearchAd = creative.adType === "google_search";
  const showImage = Boolean(creative.imageUrl) && creative.imageVisible;
  const showHeadline = creative.headerVisible && creative.headline;
  const showDescription = creative.descriptionVisible && creative.description;

  const handleClick = () => {
    router.push(`/dashboard/editor/${creative.id}?campaignId=${campaignId}`);
  };

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`Edit ${typeLabel}`}
      onKeyDown={(e) => e.key === "Enter" && handleClick()}
      onClick={handleClick}
      className="rounded-3xl overflow-hidden bg-[#1c1924] shadow-[0_8px_32px_rgba(0,0,0,0.3)] transition-all hover:translate-y-[-8px] hover:shadow-[0_16px_48px_rgba(0,0,0,0.4)] cursor-pointer"
      style={{ aspectRatio: "9/16" }}
    >
      <div className="relative w-full h-full flex flex-col">
        {/* Background Image */}
        {showImage && (
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{
              backgroundImage: `url(${assetUrl(creative.imageUrl)})`,
              filter: `brightness(${0.5 + creative.brightness / 100})`,
            }}
          />
        )}

        {/* Platform Badge */}
        <div className="absolute top-3 left-3 z-10">
          <div className={`px-2.5 py-1 rounded-full text-xs font-medium bg-gradient-to-r ${creative.platform === "instagram" ? "from-purple-500/80 to-pink-500/80" : "from-blue-500/80 to-cyan-500/80"
            } text-white backdrop-blur-sm`}>
            {typeLabel}
          </div>
          {creative.isDemo && <DemoBadge className="mt-1.5" />}
        </div>

        {/* Content Preview */}
        <div className={`relative flex-1 flex flex-col justify-end p-4 ${showImage
            ? "bg-gradient-to-t from-black/90 via-black/50 to-transparent"
            : isSearchAd
              ? "bg-white"
              : "bg-gradient-to-t from-black/80 via-black/40 to-transparent"
          }`}>
          {/* Google Search Ad specific styling */}
          {isSearchAd ? (
            <div className="space-y-2">
              <div className="text-xs text-green-600 font-medium">Ad · {creative.displayUrl || "example.com"}</div>
              {showHeadline && (
                <h3 className="text-lg font-medium text-blue-600 hover:underline cursor-pointer">
                  {creative.headline}
                </h3>
              )}
              {showHeadline && creative.extraHeadlines && creative.extraHeadlines.length > 0 && (
                creative.extraHeadlines.map((h, i) => (
                  <p key={i} className="text-base text-blue-600">{h}</p>
                ))
              )}
              {showDescription && (
                <p className="text-sm text-gray-600 mt-2">
                  {creative.description}
                </p>
              )}
              {showDescription && creative.extraDescriptions && creative.extraDescriptions.length > 0 && (
                creative.extraDescriptions.map((d, i) => (
                  <p key={i} className="text-sm text-gray-600">{d}</p>
                ))
              )}
            </div>
          ) : (
            <>
              {showHeadline && (
                <h3 className="text-lg font-semibold text-white mb-2 line-clamp-2 drop-shadow-lg">
                  {creative.headline}
                </h3>
              )}
              {showDescription && (
                <p className="text-sm text-white/90 line-clamp-3 mb-3 drop-shadow-md">
                  {creative.description}
                </p>
              )}
              {creative.ctaVisible && creative.ctaText && (
                <div className="inline-flex">
                  <span className="px-4 py-2 bg-[#e8a87c] text-black text-sm font-medium rounded-full shadow-lg">
                    {creative.ctaText}
                  </span>
                </div>
              )}
            </>
          )}
        </div>
      </div>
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

  const handleGenerateClick = () => {
    if (!selectedAdType || generating) return;
    onGenerate({
      adType: selectedAdType,
      imageMode,
      imagePrompt: imageMode === "custom" ? imagePrompt : null,
      imageVibe: imageMode === "custom" ? imageVibe : null,
    });
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
        onClick={generating ? undefined : onClose}
      />

      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
        <div role="dialog" aria-label="Add creative" className="bg-[#171520] rounded-3xl max-w-2xl w-full max-h-[80vh] overflow-hidden shadow-2xl animate-scale-in">
          {/* Generating Overlay */}
          {generating && (
            <div className="absolute inset-0 z-10 bg-[#171520]/95 flex flex-col items-center justify-center">
              <div className="w-16 h-16 mb-6 relative">
                <div className="absolute inset-0 rounded-full border-4 border-white/10"></div>
                <div className="absolute inset-0 rounded-full border-4 border-[#e8a87c] border-t-transparent animate-spin"></div>
              </div>
              <h3 className="text-xl font-serif text-white mb-2">Generating Creative</h3>
              <p className="text-white/50 text-center max-w-xs">
                Creating your ad copy and generating the image. This may take up to a minute...
              </p>
            </div>
          )}

          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-white/5">
            <div>
              <h2 className="text-xl font-serif text-white">Add Creative</h2>
              <p className="text-sm text-white/50 mt-1">
                Select a platform and ad type to generate
              </p>
            </div>
            <button
              onClick={onClose}
              disabled={generating}
              aria-label="Close"
              className="p-2 rounded-lg hover:bg-white/5 transition-colors text-white/60 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Content */}
          <div className="p-6 overflow-y-auto max-h-[60vh]">
            <div className="relative min-h-[260px]">
              {/* Step 1: Platform Selection */}
              <div
                className={`absolute inset-0 transition-all duration-300 ease-out ${
                  selectedPlatform
                    ? "opacity-0 -translate-y-1 pointer-events-none invisible"
                    : "opacity-100 translate-y-0 pointer-events-auto"
                }`}
              >
                <p className="text-xs uppercase tracking-[0.16em] text-white/40 mb-3">
                  Choose platform
                </p>
                <div className="grid grid-cols-2 gap-4">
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
                        className="p-6 rounded-2xl bg-[#1c1924] border border-white/5 hover:border-white/20 transition-all group text-left"
                      >
                        <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${platform.color} flex items-center justify-center mb-4`}>
                          <Icon className="w-6 h-6 text-white" />
                        </div>
                        <h3 className="text-lg font-medium text-white group-hover:text-[#e8a87c] transition-colors">
                          {platform.label}
                        </h3>
                        <p className="text-sm text-white/50 mt-1">
                          {platform.types.length} ad types available
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: placement OR image mode (full-width) */}
              <div
                className={`absolute inset-0 transition-all duration-300 ease-out ${
                  selectedPlatform
                    ? "opacity-100 translate-y-0 pointer-events-auto"
                    : "opacity-0 translate-y-1 pointer-events-none invisible"
                }`}
              >
                {selectedPlatform && (
                  <div className="space-y-4">
                    <button
                      onClick={() => {
                        setSelectedPlatform(null);
                        setSelectedAdType(null);
                      }}
                      className="flex items-center gap-2 text-white/60 hover:text-white transition-colors mb-1"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span className="text-sm">Back to platforms</span>
                    </button>

                    <div className="relative min-h-[230px]">
                      {/* 2A: placement selection */}
                      <div
                        className={`absolute inset-0 space-y-3 transition-all duration-250 ease-out ${
                          selectedAdType
                            ? "opacity-0 -translate-y-1 pointer-events-none invisible"
                            : "opacity-100 translate-y-0 pointer-events-auto"
                        }`}
                      >
                        <div>
                          <p className="text-xs uppercase tracking-[0.16em] text-white/40">
                            Choose placement
                          </p>
                          <p className="text-sm text-white/70 mt-1">
                            Pick where this creative will run
                          </p>
                        </div>
                        <div className="space-y-2 mt-2">
                          {AD_TYPES[selectedPlatform].types.map((adType) => {
                            const isDisabled = generating || credits < 1;
                            return (
                              <button
                                key={adType.id}
                                type="button"
                                onClick={() => setSelectedAdType(adType.id)}
                                disabled={isDisabled}
                                className="w-full rounded-2xl border border-white/5 bg-[#151221] hover:bg-[#1b1727] hover:border-[#e8a87c]/40 transition-all duration-200 flex items-center justify-between px-4 py-3 disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                <div className="flex items-center gap-3">
                                  <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center">
                                    {adType.aspectRatio ? (
                                      <ImageIcon className="w-5 h-5 text-white/60" />
                                    ) : (
                                      <Type className="w-5 h-5 text-white/60" />
                                    )}
                                  </div>
                                  <div className="text-left">
                                    <div className="flex items-center gap-2">
                                      <h4 className="font-medium text-white">
                                        {adType.label}
                                      </h4>
                                      {adType.aspectRatio && (
                                        <span className="inline-flex items-center rounded-full border border-white/10 px-2 py-[3px] text-[11px] text-white/60">
                                          {adType.aspectRatio}
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-xs text-white/50 mt-0.5">
                                      {adType.description}
                                    </p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <Coins className="w-4 h-4 text-[#e8a87c]" />
                                  <span className="text-[11px] text-white/60">1 credit</span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* 2B: image mode for the chosen placement */}
                      <div
                        className={`absolute inset-0 space-y-4 transition-all duration-250 ease-out ${
                          selectedAdType
                            ? "opacity-100 translate-y-0 pointer-events-auto"
                            : "opacity-0 translate-y-1 pointer-events-none invisible"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-xs uppercase tracking-[0.16em] text-white/40">
                              Placement selected
                            </p>
                            {(() => {
                              const placement = AD_TYPES[selectedPlatform].types.find(
                                (t) => t.id === selectedAdType
                              );
                              if (!placement) return null;
                              return (
                                <div className="mt-1 inline-flex items-center gap-2 rounded-full bg-[#151221] border border-white/10 px-3 py-1.5">
                                  <span className="text-xs text-white/75 font-medium">
                                    {placement.label}
                                  </span>
                                  {placement.aspectRatio && (
                                    <span className="text-[10px] text-white/45">
                                      {placement.aspectRatio}
                                    </span>
                                  )}
                                </div>
                              );
                            })()}
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedAdType(null)}
                            className="text-xs text-white/50 hover:text-white/80 underline-offset-2 hover:underline"
                          >
                            Change placement
                          </button>
                        </div>

                        {AD_TYPES[selectedPlatform].types.find(
                          (t) => t.id === selectedAdType && t.aspectRatio
                        ) && (
                          <div className="rounded-2xl border border-white/5 bg-gradient-to-b from-[#201a2c] to-[#151221] px-4 py-4">
                            <div className="flex items-center justify-between mb-3">
                              <div>
                                <p className="text-xs uppercase tracking-[0.16em] text-white/40">
                                  Image generation
                                </p>
                                <p className="text-sm font-medium text-white mt-1">
                                  Auto vs Custom
                                </p>
                              </div>
                              <div className="hidden md:flex items-center gap-1 text-[11px] text-white/40">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400/70" />
                                <span>Powered by AI</span>
                              </div>
                            </div>

                            <div className="inline-flex p-1 rounded-full bg-black/30 border border-white/5 mb-3">
                              <button
                                type="button"
                                onClick={() => setImageMode("auto")}
                                className={`flex-1 px-3 py-1.5 text-xs font-medium rounded-full transition-colors ${
                                  imageMode === "auto"
                                    ? "bg-[#e8a87c] text-black"
                                    : "text-white/70 hover:text-white"
                                }`}
                              >
                                Auto (brand-led)
                              </button>
                              <button
                                type="button"
                                onClick={() => setImageMode("custom")}
                                className={`flex-1 px-3 py-1.5 text-xs font-medium rounded-full transition-colors ${
                                  imageMode === "custom"
                                    ? "bg-[#e8a87c] text-black"
                                    : "text-white/70 hover:text-white"
                                }`}
                              >
                                Custom (you direct)
                              </button>
                            </div>

                            {imageMode === "auto" && (
                              <p className="text-xs text-white/50 mb-3">
                                We’ll generate an image automatically based on your brand DNA and
                                campaign details. No extra input needed.
                              </p>
                            )}

                            {imageMode === "custom" && (
                              <div className="space-y-3 mt-1">
                                <div className="space-y-1">
                                  <label className="text-xs font-medium text-white/80">
                                    Image prompt
                                  </label>
                                  <textarea
                                    aria-label="Image prompt"
                                    value={imagePrompt}
                                    onChange={(e) => setImagePrompt(e.target.value)}
                                    placeholder="e.g. Close-up of the product on a soft gradient background with warm cinematic lighting..."
                                    className="w-full py-2.5 px-3 rounded-2xl bg-[rgba(6,5,15,0.9)] border border-[rgba(250,246,241,0.09)] text-[#faf6f1] text-xs placeholder:text-white/30 min-h-[78px] resize-none transition-all duration-300 focus:outline-none focus:border-[rgba(232,168,124,0.55)] focus:shadow-[0_0_0_1px_rgba(232,168,124,0.25)]"
                                  />
                                </div>

                                <div className="space-y-1">
                                  <label className="text-xs font-medium text-white/80">
                                    Vibe
                                  </label>
                                  <div className="relative">
                                    <select
                                      aria-label="Vibe"
                                      value={imageVibe}
                                      onChange={(e) => setImageVibe(e.target.value)}
                                      className="w-full appearance-none py-2.5 px-3 pr-8 rounded-2xl bg-[rgba(6,5,15,0.9)] border border-[rgba(250,246,241,0.09)] text-[#faf6f1] text-xs transition-all duration-300 focus:outline-none focus:border-[rgba(232,168,124,0.55)] focus:shadow-[0_0_0_1px_rgba(232,168,124,0.25)]"
                                    >
                                      <option value="playful">Playful & friendly</option>
                                      <option value="professional">Professional & polished</option>
                                      <option value="bold">Bold & vibrant</option>
                                      <option value="minimal">Minimal & clean</option>
                                    </select>
                                    <div className="pointer-events-none absolute inset-y-0 right-3 flex items-center">
                                      <svg
                                        className="w-3 h-3 text-white/50"
                                        viewBox="0 0 12 8"
                                        fill="none"
                                        xmlns="http://www.w3.org/2000/svg"
                                      >
                                        <path
                                          d="M1 1.5L6 6.5L11 1.5"
                                          stroke="currentColor"
                                          strokeWidth="1.2"
                                          strokeLinecap="round"
                                          strokeLinejoin="round"
                                        />
                                      </svg>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {error && <Notice>{error}</Notice>}

                        {/* Credits warning */}
                        {credits < 1 && (
                          <div className="mt-3 p-3 rounded-xl bg-red-500/10 border border-red-500/20">
                            <p className="text-red-400 text-xs">
                              You don't have enough credits. Purchase more to continue.
                            </p>
                          </div>
                        )}

                        {/* Generate button */}
                        <div className="flex justify-end pt-3 mt-1 border-t border-white/5">
                          <button
                            type="button"
                            onClick={handleGenerateClick}
                            disabled={!selectedAdType || generating || credits < 1}
                            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#e8a87c] text-black text-sm font-medium shadow-lg disabled:opacity-60 disabled:cursor-not-allowed"
                          >
                            {generating ? (
                              <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                <span>Generating...</span>
                              </>
                            ) : (
                              <>
                                <Plus className="w-4 h-4" />
                                <span>Generate creative</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
