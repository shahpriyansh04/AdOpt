"use client";

import { useState } from "react";
import { ChevronDown, Eye, EyeOff } from "lucide-react";

export function Accordion({ children, className = "" }) {
  return (
    <div className={`space-y-3 ${className}`}>
      {children}
    </div>
  );
}

export function AccordionItem({ 
  title, 
  children,
  defaultOpen = false,
  showVisibilityToggle = false,
  isVisible = true,
  onVisibilityChange,
  className = "" 
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className={`rounded-xl bg-white/5 overflow-hidden ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3">
        <button
          onClick={() => setIsOpen(!isOpen)}
          aria-expanded={isOpen}
          className="flex-1 flex items-center gap-3 text-left text-white/80 hover:text-white transition-colors"
        >
          <ChevronDown 
            className={`w-4 h-4 flex-shrink-0 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
          />
          <span className="text-sm font-medium">{title}</span>
        </button>
        
        {showVisibilityToggle && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onVisibilityChange?.(!isVisible);
            }}
            aria-label={`${isVisible ? "Hide" : "Show"} ${title.toLowerCase()}`}
            className="p-2 rounded-lg hover:bg-white/5 transition-colors ml-2"
          >
            {isVisible ? (
              <Eye className="w-4 h-4 text-white/60" />
            ) : (
              <EyeOff className="w-4 h-4 text-white/40" />
            )}
          </button>
        )}
      </div>
      
      {/* Content */}
      <div 
        className={`overflow-hidden transition-all duration-300 ${
          isOpen ? "max-h-96 opacity-100" : "max-h-0 opacity-0 invisible"
        }`}
      >
        <div className="px-4 pb-4">
          {children}
        </div>
      </div>
    </div>
  );
}
