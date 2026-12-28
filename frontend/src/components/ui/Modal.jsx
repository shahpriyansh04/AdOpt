"use client";

import { X } from "lucide-react";
import { useDialog } from "@/lib/useDialog";

export default function Modal({ 
  isOpen, 
  onClose, 
  title,
  children,
  showClose = true,
  className = "" 
}) {
  const ref = useDialog(isOpen, onClose);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      <div className="absolute inset-0 bg-[#1e241f]/55 animate-overlay" onClick={onClose} />
      
      <div 
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`relative z-10 w-full max-w-md max-h-full overflow-y-auto p-6 sm:p-8 bg-raised text-ink rounded-panel shadow-[0_24px_60px_rgba(30,36,31,0.28)] outline-none animate-dialog ${className}`}
      >
        {showClose && (
          <button
            onClick={onClose}
            aria-label="Close"
            className="absolute top-4 right-4 p-2.5 rounded-control text-ink-soft hover:bg-hover hover:text-ink transition-colors"
          >
            <X className="w-5 h-5" strokeWidth={1.6} />
          </button>
        )}
        {title && <h2 className="text-xl font-medium mb-4 pr-10">{title}</h2>}
        {children}
      </div>
    </div>
  );
}
