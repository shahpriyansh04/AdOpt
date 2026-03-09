"use client";

import { useState, useEffect } from "react";

const defaultMessages = [
  "Gathering colors",
  "Studying values",
  "Analyzing patterns",
  "Crafting magic",
  "Almost there",
];

export default function LoadingState({ messages = defaultMessages }) {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % messages.length);
    }, 2000);
    return () => clearInterval(interval);
  }, [messages.length]);

  return (
    <div className="flex flex-col items-center justify-center py-8">
      {/* Status Pill */}
      <div className="inline-flex items-center justify-center px-4 py-2 rounded-full bg-[rgba(232,168,124,0.1)] border border-[rgba(232,168,124,0.4)] text-[#e8a87c] text-sm font-medium mb-8 animate-pulse">
        <span key={currentIndex} className="animate-fade-in">
          {messages[currentIndex]}...
        </span>
      </div>
      
      {/* Preview Card Stack */}
      <div className="relative w-40 h-56 mb-8">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="absolute inset-0 rounded-2xl bg-gradient-to-br from-[#252230] to-[#1c1924] border border-white/5"
            style={{
              transform: `rotate(${(i - 1) * 6}deg) translateY(${i * 6}px)`,
              zIndex: 3 - i,
            }}
          >
            {i === 0 && (
              <div 
                className="absolute inset-0 rounded-2xl overflow-hidden"
                style={{
                  background: "linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(232,168,124,0.08) 50%, rgba(255,255,255,0) 100%)",
                  backgroundSize: "200% 100%",
                  animation: "shimmer 2s infinite",
                }}
              />
            )}
          </div>
        ))}
      </div>
      
      {/* Pulsing dots */}
      <div className="flex items-center justify-center gap-2">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="w-2 h-2 rounded-full bg-[#e8a87c]"
            style={{
              animation: "pulse 1.5s ease-in-out infinite",
              animationDelay: `${i * 0.2}s`,
            }}
          />
        ))}
      </div>
    </div>
  );
}
