"use client";

import Link from "next/link";
import Button from "@/components/ui/Button";
import { Dna, Megaphone, Sparkles } from "lucide-react";

export default function WelcomePage() {
  return (
    <div className="min-h-screen bg-[#0f0d15] overflow-hidden relative">
      {/* Vignette background */}
      <div 
        className="absolute inset-0 pointer-events-none"
        style={{
          background: "radial-gradient(ellipse 80% 60% at 50% 40%, #171520 0%, #0f0d15 50%, #0a0812 100%)"
        }}
      />
      
      {/* Subtle glow effect at center */}
      <div className="pointer-events-none absolute inset-0">
        <div 
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[600px] rounded-full"
          style={{
            background: "radial-gradient(ellipse, rgba(232, 168, 124, 0.08) 0%, transparent 70%)",
            animation: "glow-pulse 3s ease-in-out infinite"
          }}
        />
      </div>

      <div className="relative z-10 flex flex-col items-center justify-center min-h-screen px-6 py-20">
        {/* Hero Text */}
        <div 
          className="text-center mb-16 opacity-0"
          style={{ animation: "fade-in 0.5s ease-out 0.2s forwards" }}
        >
          <h1 className="text-6xl md:text-7xl font-serif text-[#faf6f1] tracking-tight mb-4">
            AdOpt
          </h1>
          <p className="text-base text-white/60 max-w-md mx-auto leading-relaxed">
            AI-powered advertising that adapts to your brand's DNA.
          </p>
        </div>

        {/* Floating Cards */}
        <div className="flex items-center justify-center gap-6 md:gap-10 mb-16">
          {/* Card 1 - DNA Helix */}
          <div 
            className="w-28 h-36 md:w-36 md:h-44 flex items-center justify-center rounded-2xl opacity-0"
            style={{ 
              background: "rgba(28, 25, 36, 0.8)",
              border: "1px solid rgba(250, 246, 241, 0.05)",
              boxShadow: "0 20px 40px rgba(0, 0, 0, 0.4), 0 0 60px rgba(232, 168, 124, 0.1)",
              transform: "perspective(1000px) rotateX(2deg)",
              animation: "fade-in 0.5s ease-out 0.4s forwards, float 4s ease-in-out 0.9s infinite"
            }}
          >
            <Dna className="w-10 h-10 md:w-14 md:h-14 text-[#e8a87c]" strokeWidth={1.2} style={{ filter: "drop-shadow(0 0 8px rgba(232, 168, 124, 0.5))" }} />
          </div>

          {/* Card 2 - Megaphone (center, larger) */}
          <div 
            className="w-32 h-40 md:w-44 md:h-52 flex items-center justify-center rounded-2xl opacity-0"
            style={{ 
              background: "rgba(28, 25, 36, 0.8)",
              border: "1px solid rgba(250, 246, 241, 0.05)",
              boxShadow: "0 25px 50px rgba(0, 0, 0, 0.5), 0 0 80px rgba(232, 168, 124, 0.15)",
              transform: "perspective(1000px) rotateX(2deg)",
              animation: "fade-in 0.5s ease-out 0.5s forwards, float 4.5s ease-in-out 1s infinite"
            }}
          >
            <Megaphone className="w-12 h-12 md:w-16 md:h-16 text-[#e8a87c]" strokeWidth={1.2} style={{ filter: "drop-shadow(0 0 8px rgba(232, 168, 124, 0.5))" }} />
          </div>

          {/* Card 3 - Sparkles */}
          <div 
            className="w-28 h-36 md:w-36 md:h-44 flex items-center justify-center rounded-2xl opacity-0"
            style={{ 
              background: "rgba(28, 25, 36, 0.8)",
              border: "1px solid rgba(250, 246, 241, 0.05)",
              boxShadow: "0 20px 40px rgba(0, 0, 0, 0.4), 0 0 60px rgba(232, 168, 124, 0.1)",
              transform: "perspective(1000px) rotateX(2deg)",
              animation: "fade-in 0.5s ease-out 0.6s forwards, float 5s ease-in-out 1.1s infinite"
            }}
          >
            <Sparkles className="w-10 h-10 md:w-14 md:h-14 text-[#e8a87c]" strokeWidth={1.2} style={{ filter: "drop-shadow(0 0 8px rgba(232, 168, 124, 0.5))" }} />
          </div>
        </div>

        {/* Primary CTA */}
        <div 
          className="opacity-0"
          style={{ animation: "fade-in 0.5s ease-out 0.8s forwards" }}
        >
          <Link href="/auth/login">
            <Button variant="primary">
              Get started
            </Button>
          </Link>
        </div>
      </div>

      {/* Bottom gradient fade */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-[#0a0812] to-transparent pointer-events-none" />
    </div>
  );
}
