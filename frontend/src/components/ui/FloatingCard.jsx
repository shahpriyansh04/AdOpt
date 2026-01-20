"use client";

export default function FloatingCard({ 
  children, 
  icon,
  glowColor = "lime",
  className = "",
  delay = 0 
}) {
  const glowColors = {
    lime: "rgba(178, 204, 132, 0.2)",
    blue: "rgba(96, 165, 250, 0.2)",
    purple: "rgba(167, 139, 250, 0.2)",
  };

  return (
    <div 
      className={`bg-[rgba(42,42,42,0.8)] rounded-2xl p-6 border border-white/5 ${className}`}
      style={{ 
        animationDelay: `${delay}s`,
        boxShadow: `0 20px 40px rgba(0, 0, 0, 0.4), 0 0 60px ${glowColors[glowColor]}`,
        transform: "perspective(1000px) rotateX(2deg)",
        animation: `float 4s ease-in-out ${delay}s infinite`
      }}
    >
      {icon && (
        <div className="mb-4 flex items-center justify-center">
          <div className="text-[#b2cc84]" style={{ filter: "drop-shadow(0 0 8px rgba(178, 204, 132, 0.5))" }}>
            {icon}
          </div>
        </div>
      )}
      {children}
    </div>
  );
}
