"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import PhoneCard from "@/components/ui/PhoneCard";
import Pill from "@/components/ui/Pill";
import { Wand2 } from "lucide-react";

// Mock campaign creatives
const mockCreatives = [
  {
    id: 1,
    title: "Summer Vibes",
    image: "/api/proxy-image?url=https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400",
    hasVideo: false,
  },
  {
    id: 2,
    title: "Product Hero",
    image: "/api/proxy-image?url=https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400",
    hasVideo: true,
  },
  {
    id: 3,
    title: "Lifestyle Shot",
    image: "/api/proxy-image?url=https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=400",
    hasVideo: false,
  },
  {
    id: 4,
    title: "Bold Statement",
    image: "/api/proxy-image?url=https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400",
    hasVideo: true,
  },
];

export default function CampaignBoardPage() {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState(null);

  const handleCardClick = (id) => {
    setSelectedId(id);
  };

  const handleEdit = () => {
    if (selectedId) {
      router.push(`/dashboard/editor/${selectedId}`);
    }
  };

  const handleAddCreative = () => {
    router.push("/dashboard/new");
  };

  return (
    <div className="min-h-screen bg-[#121212]">
      {/* Header */}
      <div className="border-b border-white/5 bg-[#1a1a1a]/80 backdrop-blur-sm sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-6 py-5 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-serif text-white/90">Campaign Board</h1>
            <p className="text-sm text-white/50 mt-1">Summer Sale Campaign</p>
          </div>
          <div className="flex items-center gap-4">
            <Pill color="glow">4 Creatives</Pill>
            <Button variant="primary" disabled={!selectedId} onClick={handleEdit}>
              Edit Selected
            </Button>
          </div>
        </div>
      </div>

      {/* Horizontal Scroll Rail */}
      <div className="py-12">
        <div className="px-6 overflow-x-auto" style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}>
          <div className="flex gap-6 pb-4" style={{ minWidth: "max-content" }}>
            {mockCreatives.map((creative, index) => (
              <div 
                key={creative.id}
                className={`relative flex-shrink-0 w-64 opacity-0 animate-fade-in transition-transform duration-300 ${
                  selectedId === creative.id ? "scale-105" : ""
                }`}
                style={{ animationDelay: `${0.1 + index * 0.1}s`, animationFillMode: "forwards" }}
              >
                <PhoneCard
                  image={creative.image}
                  title={creative.title}
                  hasVideo={creative.hasVideo}
                  onClick={() => handleCardClick(creative.id)}
                  className={`${
                    selectedId === creative.id 
                      ? "ring-2 ring-[#b2cc84] ring-offset-2 ring-offset-[#121212]" 
                      : ""
                  }`}
                />
                
                {/* Animate Button - appears when selected */}
                {selectedId === creative.id && (
                  <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 animate-scale-in z-10">
                    <button className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white text-[#1a1a1a] text-sm font-medium shadow-lg hover:bg-white/90 transition-colors">
                      <Wand2 className="w-4 h-4" />
                      <span>Animate</span>
                    </button>
                  </div>
                )}
              </div>
            ))}

            {/* Add Creative Ghost Card */}
            <div 
              className="flex-shrink-0 w-64 opacity-0 animate-fade-in"
              style={{ animationDelay: "0.5s", animationFillMode: "forwards" }}
            >
              <PhoneCard isGhost onClick={handleAddCreative} />
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Action Bar */}
      <div className="fixed bottom-0 left-64 right-0 bg-gradient-to-t from-[#121212] via-[#121212] to-transparent py-8 pointer-events-none">
        <div className="max-w-7xl mx-auto px-6 flex justify-between items-center pointer-events-auto">
          <div className="text-sm text-white/50">
            {selectedId ? (
              <span>Selected: <span className="text-white">{mockCreatives.find(c => c.id === selectedId)?.title}</span></span>
            ) : (
              <span>Select a creative to edit</span>
            )}
          </div>
          <div className="flex gap-3">
            <Button variant="outline" onClick={() => router.back()}>
              Back
            </Button>
            <Button variant="primary" onClick={handleAddCreative}>
              + Add Creative
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
