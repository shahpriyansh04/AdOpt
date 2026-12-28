"use client";

import { forwardRef } from "react";

const base = "inline-flex items-center justify-center gap-2.5 rounded-control font-medium whitespace-nowrap transition-colors duration-200";
const solid = `${base} min-h-12 px-6 text-base bg-solid text-on-solid hover:bg-solid-hover`;

const variantStyles = {
  primary: solid,
  // Separate name kept for the pages that use it for "let AI do this" actions
  magic: solid,
  outline: `${base} min-h-12 px-6 text-base border border-line-strong text-ink hover:bg-hover`,
  ghost: `${base} min-h-10 px-4 text-sm text-ink-soft hover:bg-hover hover:text-ink`,
};

const Button = forwardRef(function Button({ 
  children, 
  variant = "primary", 
  className = "", 
  disabled = false,
  ...props 
}, ref) {
  return (
    <button 
      ref={ref}
      className={`${variantStyles[variant]} ${disabled ? "opacity-50 cursor-not-allowed pointer-events-none" : ""} ${className}`}
      disabled={disabled}
      {...props}
    >
      {children}
    </button>
  );
});

export default Button;
