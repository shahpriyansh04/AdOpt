"use client";

import { useEffect, useCallback } from "react";
import { X } from "lucide-react";

export default function Modal({ 
  isOpen, 
  onClose, 
  title,
  children,
  showClose = true,
  className = "" 
}) {
  const handleEscape = useCallback((e) => {
    if (e.key === "Escape") onClose?.();
  }, [onClose]);

  useEffect(() => {
    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "";
    };
  }, [isOpen, handleEscape]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
      {/* Backdrop with blur */}
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-xl"
        style={{ animation: "fade-in 0.3s ease-out forwards" }}
        onClick={onClose}
      />
      
      {/* Modal content */}
      <div 
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`relative z-10 w-full max-w-md p-8 bg-[rgba(20,20,20,0.85)] backdrop-blur-2xl rounded-3xl shadow-[0_25px_80px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.08)] border border-white/8 ${className}`}
        style={{ animation: "scale-in 0.3s ease-out forwards" }}
        onClick={(e) => e.stopPropagation()}
      >
        {showClose && (
          <button
            onClick={onClose}
            aria-label="Close"
            className="absolute top-4 right-4 p-2 rounded-full hover:bg-white/5 transition-colors text-white/60 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        )}
        {title && <h2 className="text-xl font-serif text-white mb-4">{title}</h2>}
        {children}
      </div>
    </div>
  );
}
