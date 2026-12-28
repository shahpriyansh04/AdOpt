"use client";

import { useEffect, useCallback } from "react";
import { X } from "lucide-react";

export default function Drawer({ 
  isOpen, 
  onClose, 
  title,
  children,
  position = "right",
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

  return (
    <>
      {/* Backdrop */}
      <div 
        className={`fixed inset-0 z-40 bg-black/50 transition-opacity duration-300 ${
          isOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
        onClick={onClose}
      />
      
      {/* Drawer */}
      <div 
        role="dialog"
        aria-label={title}
        className={`fixed z-50 top-0 ${position === "right" ? "right-0" : "left-0"} h-full w-80 bg-[#171520] shadow-[-10px_0_40px_rgba(0,0,0,0.5)] transition-[transform,visibility] duration-300 ease-out ${
          isOpen 
            ? "translate-x-0" 
            : `invisible ${position === "right" ? "translate-x-full" : "-translate-x-full"}`
        } ${className}`}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-white/5">
          {title && (
            <h2 className="text-lg font-medium text-white">{title}</h2>
          )}
          <button
            onClick={onClose}
            aria-label="Close"
            className="p-2 rounded-lg hover:bg-white/5 transition-colors text-white/60 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        
        {/* Content */}
        <div className="p-6 overflow-y-auto h-[calc(100%-80px)]">
          {children}
        </div>
      </div>
    </>
  );
}

export function DrawerItem({ children, onClick, className = "" }) {
  return (
    <button
      onClick={onClick}
      className={`w-full text-left py-3 text-white/80 hover:text-white transition-colors ${className}`}
    >
      {children}
    </button>
  );
}

export function DrawerSeparator() {
  return <div className="h-px bg-white/5 my-4" />;
}
