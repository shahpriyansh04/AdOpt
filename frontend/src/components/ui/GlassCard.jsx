"use client";

export default function GlassCard({ 
  className = "", 
  variant = "default",
  style = {},
  children 
}) {
  const variants = {
    default: "bg-[rgba(23,21,32,0.7)] backdrop-blur-xl border border-[rgba(250,246,241,0.05)] shadow-[0_4px_30px_rgba(0,0,0,0.3),inset_0_1px_0_rgba(250,246,241,0.05)] rounded-2xl p-6",
    heavy: "bg-[rgba(15,13,21,0.85)] backdrop-blur-2xl border border-[rgba(250,246,241,0.08)] shadow-[0_8px_40px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(250,246,241,0.08)] rounded-2xl p-6",
    subtle: "bg-[rgba(28,25,36,0.5)] backdrop-blur-md border border-[rgba(250,246,241,0.05)] rounded-2xl p-6",
  };

  return (
    <div className={`${variants[variant]} ${className}`} style={style}>
      {children}
    </div>
  );
}
