"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import CampaignRow from "@/components/CampaignRow";
import DemoBadge from "@/components/ui/DemoBadge";
import Notice from "@/components/ui/Notice";
import { Band } from "@/components/ui/Page";
import { useBrand } from "@/contexts/BrandContext";
import { ANGLES } from "@/lib/angles";
import { apiFetch } from "@/lib/api";
import { compact, percent, sampleMetrics } from "@/lib/sampleMetrics";
import { Sparkles, Search, ArrowRight, Loader2 } from "lucide-react";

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
  const brand = useBrand();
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

  const stats = [
    { label: "Active Campaigns", value: existingCampaigns.length },
    { label: "Total Reach", value: compact(metrics.impressions), sample: true },
    { label: "Conversion Rate", value: percent(metrics.conversionRate), sample: true },
  ];

  return (
    <div className="pb-16">
      {/* Write an idea */}
      <form onSubmit={handleSearch} className="px-5 md:px-12 pt-10 md:pt-16 pb-9 md:pb-12 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
        <div className="flex-1 relative flex items-center">
          <Search className="absolute left-0 w-6 h-6 pointer-events-none" strokeWidth={1.6} />
          <input
            type="text"
            aria-label="Campaign idea"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setError(null); // Clear error when user types
            }}
            placeholder="What would you like to create today?"
            className="w-full py-3 pl-10 bg-transparent border-b border-line-strong focus:border-ink outline-none text-[18px] md:text-[28px] font-medium tracking-[-0.02em] text-ellipsis placeholder:text-ink-soft transition-colors"
          />
        </div>

        <Button type="button" onClick={handleCreate} disabled={loading || creating || !searchQuery.trim()}>
          {creating ? (
            <>
              <Loader2 className="w-[18px] h-[18px] animate-spin" />
              <span>Creating...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-[18px] h-[18px]" strokeWidth={1.6} />
              <span>Create</span>
            </>
          )}
        </Button>
      </form>

      {error && <Notice className="mx-5 md:mx-12 mb-9">{error}</Notice>}

      {/* No Brand DNA Warning */}
      {noBrandDna && (
        <div className="mx-5 md:mx-12 mb-9 px-5 py-4 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border border-line-strong">
          <p>Complete your brand setup to get personalized campaign suggestions.</p>
          <button onClick={() => router.push("/onboarding")} className="min-h-10 font-medium underline underline-offset-4 decoration-line-strong hover:decoration-ink">
            Start Brand Setup
          </button>
        </div>
      )}

      {/* Suggestions hang from the brand band */}
      <Band>
        <h2 className="font-semibold tracking-normal">{noBrandDna || genericIdeas ? "Popular campaigns" : "Suggested for your brand"}</h2>
        {demoIdeas && <DemoBadge className="-ml-5">Demo ideas</DemoBadge>}
        {brand.name && <span className="md:ml-auto max-w-full truncate">{brand.name}</span>}
      </Band>
      <div className="px-5 md:px-12 grid lg:grid-cols-3">
        {loading
          ? [1, 2, 3].map((i) => (
              <div key={i} role="status" aria-label="Loading ideas" className="py-8 lg:px-8 lg:first:pl-0">
                <div className="h-4 w-20 bg-rail animate-pulse" />
                <div className="mt-6 h-7 w-3/4 bg-rail animate-pulse" />
                <div className="mt-3 h-4 bg-rail animate-pulse" />
              </div>
            ))
          : suggestions.map((suggestion) => {
              const angle = ANGLES[suggestion.angle] || { label: ANGLES.educate.label, icon: Sparkles };
              return (
                <div
                  key={suggestion.id}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key !== "Enter" && e.key !== " ") return;
                    e.preventDefault();
                    handleSuggestionClick(suggestion);
                  }}
                  onClick={() => handleSuggestionClick(suggestion)}
                  className={`group flex flex-col py-7 lg:py-8 lg:px-8 lg:first:pl-0 lg:last:pr-0 border-b lg:border-b-0 lg:border-l lg:first:border-l-0 border-line ${creating ? "opacity-50 pointer-events-none" : ""}`}
                >
                  <span className="flex items-center gap-2 text-sm">
                    <angle.icon className="w-[17px] h-[17px]" strokeWidth={1.6} />
                    {angle.label}
                  </span>
                  <h3 className="mt-4 lg:mt-5 text-[23px] leading-[1.2] font-medium tracking-[-0.02em]">{suggestion.title}</h3>
                  <p className="mt-2.5 mb-5 text-[15px] text-ink-soft">{suggestion.subtitle}</p>
                  <span className="mt-auto flex items-center gap-2 text-[15px] font-medium underline-offset-4 group-hover:underline">
                    {creating ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Creating...
                      </>
                    ) : (
                      <>
                        Start campaign
                        <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" strokeWidth={1.6} />
                      </>
                    )}
                  </span>
                </div>
              );
            })}
      </div>

      {/* Existing Campaigns Section */}
      {existingCampaigns.length > 0 && (
        <section className="mt-12 md:mt-16 px-5 md:px-12">
          <h2 className="pb-4 border-b border-line-strong text-xl font-medium">Your Campaigns ({existingCampaigns.length})</h2>
          {existingCampaigns.map((campaign) => (
            <CampaignRow key={campaign.id} campaign={campaign} />
          ))}
        </section>
      )}

      {/* Quick Stats */}
      <dl className="mt-12 md:mt-16 mx-5 md:mx-12 grid sm:grid-cols-3 gap-y-6 pt-6 border-t border-line-strong">
        {stats.map(({ label, value, sample }) => (
          <div key={label} className="flex sm:flex-col items-baseline justify-between sm:justify-start gap-x-4 gap-y-1">
            <dt className="min-h-[27px] flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-ink-soft">
              {label}
              {sample && <DemoBadge>Sample data</DemoBadge>}
            </dt>
            <dd className="text-[28px] md:text-[34px] leading-tight font-medium tracking-[-0.03em]">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
