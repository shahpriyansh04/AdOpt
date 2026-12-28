"use client";

import { X } from "lucide-react";
import { useDialog } from "@/lib/useDialog";

export default function Modal({ 
  isOpen, 
  onClose, 
  title,
  description,
  children,
  busy = false,
  className = "max-w-md" 
}) {
  const close = busy ? undefined : onClose;
  const ref = useDialog(isOpen, close);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      <div className="absolute inset-0 bg-[#1e241f]/55 animate-overlay" onClick={close} />
      
      <div 
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`relative z-10 w-full max-h-full overflow-y-auto p-6 sm:p-8 bg-raised text-ink shadow-[0_24px_60px_rgba(30,36,31,0.28)] outline-none animate-dialog ${className}`}
      >
        <button
          onClick={onClose}
          disabled={busy}
          aria-label="Close"
          className="absolute top-4 right-4 p-2.5 text-ink-soft hover:bg-hover hover:text-ink transition-colors disabled:opacity-50"
        >
          <X className="w-5 h-5" strokeWidth={1.6} />
        </button>
        <h2 className="text-[22px] leading-tight font-medium tracking-[-0.02em] pr-10">{title}</h2>
        {description && <p className="mt-1.5 pr-10 text-[15px] text-ink-soft">{description}</p>}
        <div className="mt-6">{children}</div>
      </div>
    </div>
  );
}
