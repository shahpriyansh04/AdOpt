"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import Pill from "@/components/ui/Pill";

// Mock brand data
const mockBrandData = {
  colors: ["#1a1a2e", "#16213e", "#0f3460", "#e94560", "#f5f5f5"],
  typography: {
    heading: "Poppins",
    body: "Inter",
  },
  values: ["Innovation", "Trust", "Simplicity", "Growth"],
  toneOfVoice: ["Professional", "Friendly", "Confident"],
  images: [
    "/api/proxy-image?url=https://images.unsplash.com/photo-1559136555-9303baea8ebd?w=200",
    "/api/proxy-image?url=https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=200",
    "/api/proxy-image?url=https://images.unsplash.com/photo-1553484771-371a605b060b?w=200",
    "/api/proxy-image?url=https://images.unsplash.com/photo-1551434678-e076c223a692?w=200",
  ],
};

export default function BrandDNAPage() {
  const router = useRouter();

  const handleContinue = () => {
    router.push("/dashboard");
  };

  return (
    <div className="min-h-screen bg-[#121212] pb-32">
      <div className="max-w-5xl mx-auto px-6 py-12">
        {/* Header */}
        <div className="text-center mb-12 opacity-0 animate-fade-in" style={{ animationDelay: "0.1s", animationFillMode: "forwards" }}>
          <h1 className="text-4xl font-serif text-white/90 mb-3">Your Brand DNA</h1>
          <p className="text-sm text-white/50">We've analyzed your brand. Here's what we found.</p>
        </div>

        {/* Bento Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 auto-rows-[140px]">
          {/* Color Palette */}
          <div 
            className="col-span-2 bg-[#2a2a2a] rounded-3xl p-6 opacity-0 animate-fade-in" 
            style={{ animationDelay: "0.2s", animationFillMode: "forwards" }}
          >
            <span className="text-xs font-medium uppercase tracking-[0.08em] text-white/50 block mb-4">Color Palette</span>
            <div className="flex items-center gap-3">
              {mockBrandData.colors.map((color, i) => (
                <div
                  key={i}
                  className="w-10 h-10 rounded-full shadow-lg transition-transform hover:scale-110"
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>

          {/* Typography */}
          <div 
            className="col-span-2 row-span-2 bg-[#2a2a2a] rounded-3xl p-6 opacity-0 animate-fade-in" 
            style={{ animationDelay: "0.3s", animationFillMode: "forwards" }}
          >
            <span className="text-xs font-medium uppercase tracking-[0.08em] text-white/50 block mb-4">Typography</span>
            <div className="flex flex-col justify-center h-[calc(100%-32px)]">
              <div className="text-7xl font-bold bg-gradient-to-r from-[#b2cc84] to-[#d4e4b0] bg-clip-text text-transparent mb-4">Aa</div>
              <div className="space-y-1 text-sm">
                <p className="text-white/50">Heading: <span className="text-white">{mockBrandData.typography.heading}</span></p>
                <p className="text-white/50">Body: <span className="text-white">{mockBrandData.typography.body}</span></p>
              </div>
            </div>
          </div>

          {/* Images Mosaic */}
          <div 
            className="col-span-2 row-span-2 bg-[#2a2a2a] rounded-3xl overflow-hidden opacity-0 animate-fade-in" 
            style={{ animationDelay: "0.4s", animationFillMode: "forwards" }}
          >
            <div className="grid grid-cols-2 grid-rows-2 h-full">
              {mockBrandData.images.map((img, i) => (
                <div
                  key={i}
                  className="bg-cover bg-center"
                  style={{ backgroundImage: `url(${img})` }}
                />
              ))}
            </div>
          </div>

          {/* Brand Values */}
          <div 
            className="col-span-2 bg-[#2a2a2a] rounded-3xl p-6 opacity-0 animate-fade-in" 
            style={{ animationDelay: "0.5s", animationFillMode: "forwards" }}
          >
            <span className="text-xs font-medium uppercase tracking-[0.08em] text-white/50 block mb-4">Brand Values</span>
            <div className="flex flex-wrap gap-2">
              {mockBrandData.values.map((value, i) => (
                <Pill key={i} color="lime">{value}</Pill>
              ))}
            </div>
          </div>

          {/* Tone of Voice */}
          <div 
            className="col-span-2 bg-[#2a2a2a] rounded-3xl p-6 opacity-0 animate-fade-in" 
            style={{ animationDelay: "0.6s", animationFillMode: "forwards" }}
          >
            <span className="text-xs font-medium uppercase tracking-[0.08em] text-white/50 block mb-4">Tone of Voice</span>
            <div className="flex flex-wrap gap-2">
              {mockBrandData.toneOfVoice.map((tone, i) => (
                <Pill key={i} color={i === 0 ? "blue" : i === 1 ? "purple" : "lime"}>{tone}</Pill>
              ))}
            </div>
          </div>

          {/* Visual Style */}
          <div 
            className="col-span-2 bg-[#2a2a2a] rounded-3xl p-6 opacity-0 animate-fade-in" 
            style={{ animationDelay: "0.7s", animationFillMode: "forwards" }}
          >
            <span className="text-xs font-medium uppercase tracking-[0.08em] text-white/50 block mb-4">Visual Style</span>
            <div className="flex gap-2">
              <Pill color="filled">Modern</Pill>
              <Pill color="filled">Minimal</Pill>
              <Pill color="filled">Bold</Pill>
            </div>
          </div>
        </div>
      </div>

      {/* Action Bar */}
      <div 
        className="fixed bottom-0 left-0 right-0 bg-gradient-to-t from-[#121212] via-[#121212] to-transparent py-8 opacity-0 animate-fade-in"
        style={{ animationDelay: "0.8s", animationFillMode: "forwards" }}
      >
        <div className="max-w-5xl mx-auto px-6 flex justify-center">
          <Button variant="primary" onClick={handleContinue}>
            Looks good
          </Button>
        </div>
      </div>
    </div>
  );
}
