"use client";

export default function SuggestionCard({ 
  title,
  subtitle,
  backgroundImage,
  onClick,
  className = "" 
}) {
  return (
    <div 
      className={`relative rounded-2xl overflow-hidden cursor-pointer group transition-all duration-300 hover:scale-[1.02] ${className}`}
      style={{ aspectRatio: "3/4" }}
      onClick={onClick}
    >
      {/* Background */}
      {backgroundImage ? (
        <div 
          className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-105"
          style={{ backgroundImage: `url(${backgroundImage})` }}
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-[#1c1924] to-[#171520]" />
      )}
      
      {/* Gradient Overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
      
      {/* Shadow on hover */}
      <div 
        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" 
        style={{ boxShadow: "inset 0 -60px 60px -30px rgba(0,0,0,0.5)" }} 
      />
      
      {/* Content */}
      <div className="absolute bottom-0 left-0 right-0 p-6">
        <h3 className="text-xl font-serif text-white mb-1">{title}</h3>
        {subtitle && (
          <p className="text-sm text-white/60">{subtitle}</p>
        )}
      </div>
    </div>
  );
}
