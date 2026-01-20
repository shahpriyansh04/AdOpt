"use client";

export default function Pill({ 
  children, 
  color = "filled",
  className = "" 
}) {
  const colorClasses = {
    lime: "bg-transparent border border-[rgba(178,204,132,0.5)] text-[#b2cc84]",
    blue: "bg-transparent border border-[rgba(96,165,250,0.5)] text-[#60a5fa]", 
    purple: "bg-transparent border border-[rgba(167,139,250,0.5)] text-[#a78bfa]",
    filled: "bg-[#2a2a2a] border-none text-white/80",
    glow: "bg-[rgba(178,204,132,0.1)] border border-[rgba(178,204,132,0.4)] text-[#b2cc84] shadow-[0_0_20px_rgba(178,204,132,0.2)]",
  };

  return (
    <span className={`inline-flex items-center justify-center px-3.5 py-1.5 rounded-full text-[13px] font-medium ${colorClasses[color]} ${className}`}>
      {children}
    </span>
  );
}
