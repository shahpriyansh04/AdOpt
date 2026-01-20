"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import SuggestionCard from "@/components/ui/SuggestionCard";
import { Sparkles, Search } from "lucide-react";

const suggestions = [
  {
    id: 1,
    title: "Summer Sale Campaign",
    subtitle: "Boost conversions with seasonal offers",
    image: "/api/proxy-image?url=https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=400",
  },
  {
    id: 2,
    title: "Brand Awareness",
    subtitle: "Expand your reach to new audiences",
    image: "/api/proxy-image?url=https://images.unsplash.com/photo-1557804506-669a67965ba0?w=400",
  },
  {
    id: 3,
    title: "Product Launch",
    subtitle: "Create buzz for your new release",
    image: "/api/proxy-image?url=https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=400",
  },
];

export default function DashboardPage() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push("/dashboard/campaign");
    }
  };

  const handleSuggestionClick = (suggestion) => {
    setSearchQuery(suggestion.title);
    router.push("/dashboard/campaign");
  };

  const handleSuggest = () => {
    const randomSuggestion = suggestions[Math.floor(Math.random() * suggestions.length)];
    setSearchQuery(randomSuggestion.title);
  };

  return (
    <div className="min-h-screen bg-[#121212]">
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
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="What would you like to create today?"
                  className="w-full py-5 pl-8 pr-4 bg-transparent border-0 border-b border-white/10 text-white text-xl placeholder:text-white/30 focus:outline-none focus:border-[rgba(178,204,132,0.5)] transition-colors"
                />
              </div>
              
              {/* Suggest Button */}
              <Button 
                type="button" 
                variant="outline" 
                onClick={handleSuggest}
              >
                <Sparkles className="w-4 h-4" />
                <span>Suggest</span>
              </Button>
            </div>
          </form>
        </div>

        {/* Section Label */}
        <div className="mb-8 opacity-0 animate-fade-in" style={{ animationDelay: "0.2s", animationFillMode: "forwards" }}>
          <span className="text-xs font-medium uppercase tracking-[0.08em] text-white/50">Popular campaigns</span>
        </div>

        {/* Suggestion Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {suggestions.map((suggestion, index) => (
            <div 
              key={suggestion.id}
              className="opacity-0 animate-fade-in"
              style={{ animationDelay: `${0.3 + index * 0.1}s`, animationFillMode: "forwards" }}
            >
              <SuggestionCard
                title={suggestion.title}
                subtitle={suggestion.subtitle}
                backgroundImage={suggestion.image}
                onClick={() => handleSuggestionClick(suggestion)}
              />
            </div>
          ))}
        </div>

        {/* Quick Stats */}
        <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div 
            className="bg-[#2a2a2a] rounded-3xl p-6 opacity-0 animate-fade-in" 
            style={{ animationDelay: "0.6s", animationFillMode: "forwards" }}
          >
            <span className="text-xs font-medium uppercase tracking-[0.08em] text-white/50">Active Campaigns</span>
            <p className="text-4xl font-light text-white mt-3">3</p>
          </div>
          <div 
            className="bg-[#2a2a2a] rounded-3xl p-6 opacity-0 animate-fade-in" 
            style={{ animationDelay: "0.7s", animationFillMode: "forwards" }}
          >
            <span className="text-xs font-medium uppercase tracking-[0.08em] text-white/50">Total Reach</span>
            <p className="text-4xl font-light text-white mt-3">24.5k</p>
          </div>
          <div 
            className="bg-[#2a2a2a] rounded-3xl p-6 opacity-0 animate-fade-in" 
            style={{ animationDelay: "0.8s", animationFillMode: "forwards" }}
          >
            <span className="text-xs font-medium uppercase tracking-[0.08em] text-white/50">Conversion Rate</span>
            <p className="text-4xl font-light bg-gradient-to-r from-[#b2cc84] to-[#d4e4b0] bg-clip-text text-transparent mt-3">4.2%</p>
          </div>
        </div>
      </div>
    </div>
  );
}
