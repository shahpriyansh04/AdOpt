"use client";

import { Play, Plus } from "lucide-react";

export default function PhoneCard({ 
  children,
  image,
  title,
  subtitle,
  hasVideo = false,
  isGhost = false,
  onClick,
  className = "" 
}) {
  if (isGhost) {
    return (
      <div 
        className={`rounded-3xl border-2 border-dashed border-white/15 bg-transparent flex items-center justify-center cursor-pointer transition-all hover:border-[rgba(232,168,124,0.4)] hover:bg-[rgba(232,168,124,0.05)] ${className}`}
        style={{ aspectRatio: "9/16" }}
        onClick={onClick}
      >
        <div className="text-center">
          <div className="w-12 h-12 mx-auto mb-3 rounded-full border-2 border-dashed border-white/20 flex items-center justify-center">
            <Plus className="w-5 h-5 text-white/30" />
          </div>
          <p className="text-sm text-white/40">Add Creative</p>
        </div>
      </div>
    );
  }

  return (
    <div 
      className={`rounded-3xl overflow-hidden bg-[#1c1924] cursor-pointer group shadow-[0_8px_32px_rgba(0,0,0,0.3)] transition-all hover:translate-y-[-8px] hover:shadow-[0_16px_48px_rgba(0,0,0,0.4)] ${className}`}
      style={{ aspectRatio: "9/16" }}
      onClick={onClick}
    >
      <div className="relative w-full h-full">
        {/* Background Image */}
        {image && (
          <div 
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url(${image})` }}
          />
        )}
        
        {/* Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
        
        {/* Video Play Button */}
        {hasVideo && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-14 h-14 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center group-hover:bg-white/30 transition-colors">
              <Play className="w-6 h-6 text-white ml-1" fill="white" />
            </div>
          </div>
        )}
        
        {/* Content */}
        <div className="absolute bottom-0 left-0 right-0 p-4">
          {title && (
            <h3 className="text-lg font-semibold text-white mb-1">{title}</h3>
          )}
          {subtitle && (
            <p className="text-sm text-white/70">{subtitle}</p>
          )}
          {children}
        </div>
      </div>
    </div>
  );
}
