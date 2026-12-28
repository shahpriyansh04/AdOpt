"use client";

import { X } from "lucide-react";
import { useDialog } from "@/lib/useDialog";

export default function Drawer({ 
  isOpen, 
  onClose, 
  title,
  children,
  footer,
  position = "right",
  className = "" 
}) {
  const ref = useDialog(isOpen, onClose);

  return (
    <>
      <div 
        className={`fixed inset-0 z-40 bg-[#1e241f]/45 transition-opacity duration-250 ${
          isOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
        onClick={onClose}
      />
      
      <div 
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal={isOpen}
        aria-label={title}
        className={`fixed z-50 top-0 ${position === "right" ? "right-0" : "left-0"} h-dvh w-80 max-w-[85vw] flex flex-col bg-raised text-ink outline-none transition-[transform,visibility] duration-250 ease-out ${
          isOpen 
            ? "translate-x-0 shadow-[0_24px_60px_rgba(30,36,31,0.28)]" 
            : `invisible ${position === "right" ? "translate-x-full" : "-translate-x-full"}`
        } ${className}`}
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-line">
          {title && (
            <h2 className="text-xl font-medium">{title}</h2>
          )}
          <button
            onClick={onClose}
            aria-label="Close"
            className="-mr-2.5 p-2.5 rounded-control text-ink-soft hover:bg-hover hover:text-ink transition-colors"
          >
            <X className="w-5 h-5" strokeWidth={1.6} />
          </button>
        </div>
        
        <div className="flex-1 px-6 py-5 overflow-y-auto">
          {children}
        </div>
        {footer && <div className="px-6 py-5 text-xs text-ink-soft">{footer}</div>}
      </div>
    </>
  );
}

export function DrawerItem({ children, onClick, tone = "default" }) {
  const tones = { default: "text-ink", quiet: "text-sm text-ink-soft hover:text-ink", danger: "text-danger" };
  return (
    <button
      onClick={onClick}
      className={`-mx-3 w-[calc(100%+1.5rem)] px-3 py-2.5 text-left rounded-control hover:bg-hover transition-colors ${tones[tone]}`}
    >
      {children}
    </button>
  );
}

export function DrawerSeparator() {
  return <div className="h-px bg-line my-4" />;
}
