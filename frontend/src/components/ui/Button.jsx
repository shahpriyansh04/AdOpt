"use client";

import { forwardRef } from "react";

const base = "inline-flex items-center justify-center gap-2.5 min-h-12 px-6 text-base font-medium whitespace-nowrap transition-colors duration-200";

const variantStyles = {
  primary: `${base} bg-solid text-on-solid hover:bg-solid-hover`,
  outline: `${base} border border-line-strong hover:bg-hover`,
  danger: `${base} bg-danger text-on-solid hover:bg-danger/90`,
  "danger-outline": `${base} border border-danger/60 text-danger hover:bg-danger-soft`,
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
