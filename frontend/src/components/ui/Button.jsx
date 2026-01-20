"use client";

import { forwardRef } from "react";

const baseStyles = "inline-flex items-center justify-center gap-2 font-medium transition-all duration-300 whitespace-nowrap";

const variantStyles = {
  primary: `${baseStyles} py-3.5 px-8 rounded-full bg-gradient-to-r from-[#5a6940] via-[#7a8b5a] to-[#6b7a4a] text-[#1a1a1a] text-[15px] font-semibold shadow-[0_4px_20px_rgba(107,122,74,0.3),inset_0_1px_0_rgba(255,255,255,0.15)] hover:translate-y-[-2px] hover:shadow-[0_8px_30px_rgba(107,122,74,0.4)] active:translate-y-0`,
  
  outline: `${baseStyles} py-3.5 px-8 rounded-full bg-transparent border border-white/15 text-white/80 text-[15px] hover:bg-white/5 hover:border-white/25 hover:text-white`,
  
  ghost: `${baseStyles} py-2.5 px-5 rounded-xl bg-transparent text-white/60 text-sm hover:bg-white/5 hover:text-white`,
  
  magic: `${baseStyles} py-3 px-6 rounded-full bg-gradient-to-r from-[#7a8b5a] via-[#b2cc84] to-[#8a9b6a] text-[#1a1a1a] text-sm font-semibold shadow-[0_4px_24px_rgba(178,204,132,0.35),inset_0_1px_0_rgba(255,255,255,0.2)] hover:translate-y-[-2px] hover:scale-[1.02]`,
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
