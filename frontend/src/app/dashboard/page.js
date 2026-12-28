"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import CampaignCard from "@/components/CampaignCard";
import DemoBadge from "@/components/ui/DemoBadge";
import { apiFetch } from "@/lib/api";
import { compact, percent, sampleMetrics } from "@/lib/sampleMetrics";
import { Sparkles, Search, Lightbulb, Heart, Megaphone, AlertCircle, ArrowRight, Loader2 } from "lucide-react";

// Angle labels and colors
const angleConfig = {
  educate: { label: "Educate", color: "text-blue-400", bgColor: "bg-blue-400/10", borderColor: "border-blue-400/20" },
  inspire: { label: "Inspire", color: "text-pink-400", bgColor: "bg-pink-400/10", borderColor: "border-pink-400/20" },
  promote: { label: "Promote", color: "text-amber-400", bgColor: "bg-amber-400/10", borderColor: "border-amber-400/20" },
};

// Fallback suggestions if API fails
const fallbackSuggestions = [
  {
    id: 1,
    angle: "educate",
    title: "Share Your Expertise",
    subtitle: "Build trust with valuable tips and insights",
  },
  {
    id: 2,
    angle: "inspire",
    title: "Tell Your Brand Story",
    subtitle: "Connect emotionally with your audience",
  },
  {
    id: 3,
    angle: "promote",
    title: "Showcase Your Value",
    subtitle: "Drive action with compelling offers",
  },
];

export default function DashboardPage() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [existingCampaigns, setExistingCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState(null);
  const [noBrandDna, setNoBrandDna] = useState(false);
  const [genericIdeas, setGenericIdeas] = useState(false);
  const [demoIdeas, setDemoIdeas] = useState(false);
  const metrics = sampleMetrics(existingCampaigns);

  // Check if campaign exists, if not create it, then navigate
  const handleCampaignClick = async (name, description, angle, isDemo) => {
    const token = localStorage.getItem("authToken");
    if (!token) {
      router.push("/auth/login");
      return;
    }

    setCreating(true);
    try {
      // First, check if a campaign with this name already exists
      const existingCampaign = existingCampaigns.find(
        (c) => c.name.toLowerCase().trim() === name.toLowerCase().trim()
      );

      if (existingCampaign) {
        // Campaign exists, navigate to it
        router.push(`/dashboard/campaign/${existingCampaign.id}`);
        setCreating(false);
        return;
      }

      // Campaign doesn't exist, create a new one
      const res = await apiFetch("/api/v1/campaigns", {
        method: "POST",
        body: JSON.stringify({ name, description, angle, isDemo }),
      });

      if (!res.ok) {
        throw new Error("Failed to create campaign");
      }

      const data = await res.json();
      // Update local campaigns list
      setExistingCampaigns((prev) => [data.campaign, ...prev]);
      router.push(`/dashboard/campaign/${data.campaign.id}`);
    } catch (err) {
      console.error("Error handling campaign:", err);
      setError(err.message);
      setCreating(false);
    }
  };

  // Fetch campaign suggestions and existing campaigns on mount
  useEffect(() => {
    const fetchData = async () => {
      const token = localStorage.getItem("authToken");
      if (!token) {
        setLoading(false);
        setSuggestions(fallbackSuggestions);
        return;
      }

      try {
        // Fetch both suggestions and existing campaigns in parallel
        const [suggestionsRes, campaignsRes] = await Promise.all([
          apiFetch("/api/v1/campaigns/suggestions"),
          apiFetch("/api/v1/campaigns"),
        ]);

        // Handle suggestions
        if (suggestionsRes.ok) {
          const suggestionsData = await suggestionsRes.json();
          if (suggestionsData.error === "no_brand_dna") {
            setNoBrandDna(true);
            setSuggestions(fallbackSuggestions);
          } else if (suggestionsData.suggestions && suggestionsData.suggestions.length > 0) {
            setSuggestions(suggestionsData.suggestions);
            setDemoIdeas(Boolean(suggestionsData.isDemo));
          } else {
            setSuggestions(fallbackSuggestions);
          }
        } else {
          const failure = await suggestionsRes.json().catch(() => ({}));
          setError(failure.error || "Campaign ideas could not be loaded.");
          setGenericIdeas(true);
          setSuggestions(fallbackSuggestions);
        }

        // Handle existing campaigns
        if (campaignsRes.ok) {
          const campaignsData = await campaignsRes.json();
          setExistingCampaigns(campaignsData.campaigns || []);
        }
      } catch (err) {
        console.error("Error fetching data:", err);
        setError(err.message);
        setSuggestions(fallbackSuggestions);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    handleCreate();
  };

  const handleSuggestionClick = (suggestion) => {
    if (creating) return;
    setSearchQuery(suggestion.title);
    handleCampaignClick(suggestion.title, suggestion.subtitle, suggestion.angle, demoIdeas);
  };

  const handleCreate = async () => {
    if (!searchQuery.trim() || creating) return;

    const token = localStorage.getItem("authToken");
    if (!token) {
      router.push("/auth/login");
      return;
    }

    setCreating(true);
    setError(null);

    try {
      // First, generate campaign details from user input
      const generateRes = await apiFetch("/api/v1/campaigns/generate", {
        method: "POST",
        body: JSON.stringify({ input: searchQuery.trim() }),
      });

      if (!generateRes.ok) {
        const errorData = await generateRes.json();
        throw new Error(errorData.error === "no_brand_dna" 
          ? "Please complete onboarding first" 
          : errorData.message || errorData.error || "Failed to generate campaign");
      }

      const generateData = await generateRes.json();
      const { name, description, angle, isDemo } = generateData.campaign;

      // Now create the campaign with generated details
      await handleCampaignClick(name, description, angle, isDemo);
    } catch (err) {
      console.error("Error creating campaign:", err);
      setError(err.message);
      setCreating(false);
    }
  };

  // Get icon for campaign angle
  const getAngleIcon = (angle) => {
    const config = angleConfig[angle] || angleConfig.educate;
    switch (angle) {
      case "educate":
        return <Lightbulb className={`w-5 h-5 ${config.color}`} />;
      case "inspire":
        return <Heart className={`w-5 h-5 ${config.color}`} />;
      case "promote":
        return <Megaphone className={`w-5 h-5 ${config.color}`} />;
      default:
        return <Sparkles className="w-5 h-5 text-[#e8a87c]" />;
    }
  };

  // Loading skeleton for suggestion cards
  const SuggestionSkeleton = () => (
    <div className="rounded-2xl bg-[#1c1924] p-6 animate-pulse">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-8 h-8 rounded-full bg-white/10" />
        <div className="h-4 bg-white/10 rounded w-16" />
      </div>
      <div className="h-6 bg-white/10 rounded mb-2 w-3/4" />
      <div className="h-4 bg-white/5 rounded w-full" />
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0f0d15]">
      <div className="max-w-5xl mx-auto px-6 py-12">
        {/* Header with Search */}
        <div className="mb-16 pt-8">
          <form onSubmit={handleSearch} className="relative">
            <div className="flex items-center gap-4">
              {/* Command-line style search input */}
              <div className="flex-1 relative flex items-center">
                <Search className="absolute left-0 w-5 h-5 text-white/30 pointer-events-none" />
                <input
                  type="text"
                  aria-label="Campaign idea"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setError(null); // Clear error when user types
                  }}
                  placeholder="What would you like to create today?"
                  className="w-full py-5 pl-8 pr-4 bg-transparent border-0 border-b border-white/10 text-white text-xl placeholder:text-white/30 focus:outline-none focus:border-[rgba(232,168,124,0.5)] transition-colors"
                />
              </div>

              {/* Create Button */}
              <Button
                type="button"
                variant="outline"
                onClick={handleCreate}
                disabled={loading || creating || !searchQuery.trim()}
              >
                {creating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Creating...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Create</span>
                  </>
                )}
              </Button>
            </div>
          </form>
          
          {/* Error Message */}
          {error && (
            <div className="mt-4 p-4 rounded-2xl bg-red-500/10 border border-red-500/20">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                <p className="text-red-400 text-sm">{error}</p>
              </div>
            </div>
          )}
        </div>

        {/* No Brand DNA Warning */}
        {noBrandDna && (
          <div
            className="mb-8 p-4 rounded-2xl bg-[#1c1924] border border-[#e8a87c]/20 opacity-0 animate-fade-in"
            style={{ animationDelay: "0.1s", animationFillMode: "forwards" }}
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-[#e8a87c] flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-white/80 text-sm">
                  Complete your brand setup to get personalized campaign suggestions.
                </p>
                <button
                  onClick={() => router.push("/onboarding")}
                  className="text-[#e8a87c] text-sm mt-1 hover:underline"
                >
                  Start Brand Setup
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Section Label */}
        <div className="mb-8 opacity-0 animate-fade-in" style={{ animationDelay: "0.2s", animationFillMode: "forwards" }}>
          <span className="text-xs font-medium uppercase tracking-[0.08em] text-white/50">
            {noBrandDna || genericIdeas ? "Popular campaigns" : "Suggested for your brand"}
          </span>
          {demoIdeas && <DemoBadge className="ml-2">Demo ideas</DemoBadge>}
        </div>

        {/* Suggestion Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {loading ? (
            // Loading skeletons
            <>
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="opacity-0 animate-fade-in"
                  style={{ animationDelay: `${0.3 + i * 0.1}s`, animationFillMode: "forwards" }}
                >
                  <SuggestionSkeleton />
                </div>
              ))}
            </>
          ) : (
            // Actual suggestions
            suggestions.map((suggestion, index) => {
              const config = angleConfig[suggestion.angle] || angleConfig.educate;
              return (
                <div
                  key={suggestion.id}
                  className="opacity-0 animate-fade-in h-full"
                  style={{ animationDelay: `${0.3 + index * 0.1}s`, animationFillMode: "forwards" }}
                >
                  <div
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => e.key === "Enter" && handleSuggestionClick(suggestion)}
                    onClick={() => handleSuggestionClick(suggestion)}
                    className={`h-full flex flex-col rounded-2xl bg-[#1c1924] p-6 cursor-pointer group transition-all duration-300 hover:scale-[1.02] border ${config.borderColor} hover:border-opacity-50 ${creating ? "opacity-50 pointer-events-none" : ""}`}
                  >
                    {/* Angle badge */}
                    <div className="flex items-center gap-2 mb-4">
                      <div className={`w-8 h-8 rounded-full ${config.bgColor} flex items-center justify-center`}>
                        {getAngleIcon(suggestion.angle)}
                      </div>
                      <span className={`text-xs font-medium uppercase tracking-wider ${config.color}`}>
                        {config.label}
                      </span>
                    </div>

                    {/* Title */}
                    <h3 className="text-lg font-medium text-white mb-2 group-hover:text-[#e8a87c] transition-colors">
                      {suggestion.title}
                    </h3>

                    {/* Subtitle */}
                    <p className="text-sm text-white/50 flex-grow">
                      {suggestion.subtitle}
                    </p>

                    {/* Action hint */}
                    <div className="flex items-center gap-1 text-white/30 group-hover:text-[#e8a87c]/70 transition-colors mt-4">
                      {creating ? (
                        <>
                          <Loader2 className="w-3 h-3 animate-spin" />
                          <span className="text-xs">Creating...</span>
                        </>
                      ) : (
                        <>
                          <span className="text-xs">Start campaign</span>
                          <ArrowRight className="w-3 h-3" />
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Existing Campaigns Section */}
        {existingCampaigns.length > 0 && (
          <>
            <div className="mt-16 mb-8 opacity-0 animate-fade-in" style={{ animationDelay: "0.6s", animationFillMode: "forwards" }}>
              <span className="text-xs font-medium uppercase tracking-[0.08em] text-white/50">
                Your Campaigns ({existingCampaigns.length})
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-16">
              {existingCampaigns.map((campaign) => (
                <CampaignCard key={campaign.id} campaign={campaign} />
              ))}
            </div>
          </>
        )}

        {/* Quick Stats */}
        <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div
            className="bg-[#1c1924] rounded-3xl p-6 opacity-0 animate-fade-in"
            style={{ animationDelay: `${0.6 + existingCampaigns.length * 0.1}s`, animationFillMode: "forwards" }}
          >
            <span className="text-xs font-medium uppercase tracking-[0.08em] text-white/50">Active Campaigns</span>
            <p className="text-4xl font-light text-white mt-3">{existingCampaigns.length}</p>
          </div>
          <div
            className="bg-[#1c1924] rounded-3xl p-6 opacity-0 animate-fade-in"
            style={{ animationDelay: `${0.7 + existingCampaigns.length * 0.1}s`, animationFillMode: "forwards" }}
          >
            <span className="text-xs font-medium uppercase tracking-[0.08em] text-white/50">Total Reach</span>
            <DemoBadge className="ml-2">Sample data</DemoBadge>
            <p className="text-4xl font-light text-white mt-3">{compact(metrics.impressions)}</p>
          </div>
          <div
            className="bg-[#1c1924] rounded-3xl p-6 opacity-0 animate-fade-in"
            style={{ animationDelay: `${0.8 + existingCampaigns.length * 0.1}s`, animationFillMode: "forwards" }}
          >
            <span className="text-xs font-medium uppercase tracking-[0.08em] text-white/50">Conversion Rate</span>
            <DemoBadge className="ml-2">Sample data</DemoBadge>
            <p className="text-4xl font-light bg-gradient-to-r from-[#e8a87c] to-[#f5c9a8] bg-clip-text text-transparent mt-3">{percent(metrics.conversionRate)}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
