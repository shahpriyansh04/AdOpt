"use client";

import { useState } from "react";
import { ChevronDown, Eye, EyeOff } from "lucide-react";

export function Accordion({ children }) {
  return <div className="divide-y divide-line">{children}</div>;
}

export function AccordionItem({ 
  title, 
  children,
  defaultOpen = false,
  showVisibilityToggle = false,
  isVisible = true,
  onVisibilityChange
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const Icon = isVisible ? Eye : EyeOff;

  return (
    <section>
      <div className="flex items-center px-3">
        <button
          onClick={() => setIsOpen(!isOpen)}
          aria-expanded={isOpen}
          className="flex-1 flex items-center gap-3 min-h-14 px-3 text-left font-medium"
        >
          <ChevronDown 
            className={`w-4 h-4 shrink-0 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
            strokeWidth={1.6}
          />
          {title}
        </button>
        
        {showVisibilityToggle && (
          <button
            onClick={() => onVisibilityChange?.(!isVisible)}
            aria-label={`${isVisible ? "Hide" : "Show"} ${title.toLowerCase()}`}
            className={`p-3 hover:bg-hover transition-colors ${isVisible ? "" : "text-ink-soft"}`}
          >
            <Icon className="w-[18px] h-[18px]" strokeWidth={1.6} />
          </button>
        )}
      </div>
      
      <div className={`grid transition-[grid-template-rows,visibility] duration-250 ease-out ${isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr] invisible"}`}>
        <div className="overflow-hidden">
          <div className="px-6 pt-1 pb-6">{children}</div>
        </div>
      </div>
    </section>
  );
}
