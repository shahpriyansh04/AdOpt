"use client";

export default function Pill({ 
  children, 
  color = "filled",
  className = "" 
}) {
  const colorClasses = {
    amber: "bg-transparent border border-[rgba(232,168,124,0.5)] text-[#e8a87c]",
    coral: "bg-transparent border border-[rgba(245,185,168,0.5)] text-[#f5b9a8]", 
    lavender: "bg-transparent border border-[rgba(199,184,234,0.5)] text-[#c7b8ea]",
    filled: "bg-[#252230] border-none text-white/80",
    glow: "bg-[rgba(232,168,124,0.1)] border border-[rgba(232,168,124,0.4)] text-[#e8a87c] shadow-[0_0_20px_rgba(232,168,124,0.2)]",
    // Aliases for backward compatibility
    lime: "bg-transparent border border-[rgba(232,168,124,0.5)] text-[#e8a87c]",
    blue: "bg-transparent border border-[rgba(199,184,234,0.5)] text-[#c7b8ea]",
    purple: "bg-transparent border border-[rgba(245,185,168,0.5)] text-[#f5b9a8]",
  };

  return (
    <span className={`inline-flex items-center justify-center px-3.5 py-1.5 rounded-full text-[13px] font-medium ${colorClasses[color]} ${className}`}>
      {children}
    </span>
  );
}
