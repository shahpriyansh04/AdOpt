"use client";

import { forwardRef } from "react";

const Input = forwardRef(function Input({
  id,
  label,
  type = "text",
  placeholder,
  helper,
  error,
  variant = "default",
  className = "",
  ...props
}, ref) {
  const variants = {
    default: "w-full py-4 px-5 rounded-2xl bg-[rgba(255,255,255,0.03)] border border-[rgba(255,255,255,0.08)] text-[#f5f5f5] text-base placeholder:text-white/35 transition-all duration-300 focus:outline-none focus:border-[rgba(178,204,132,0.4)] focus:shadow-[0_0_0_4px_rgba(178,204,132,0.1),0_0_20px_rgba(178,204,132,0.1)]",
    command: "w-full py-5 px-0 bg-transparent border-0 border-b border-[rgba(255,255,255,0.1)] text-[#f5f5f5] text-lg placeholder:text-white/30 focus:outline-none focus:border-b-[rgba(178,204,132,0.5)]",
  };

  return (
    <div className="space-y-2">
      {label && (
        <label 
          htmlFor={id} 
          className="block text-xs font-medium uppercase tracking-[0.08em] text-white/50"
        >
          {label}
        </label>
      )}
      <input
        ref={ref}
        id={id}
        type={type}
        placeholder={placeholder}
        className={`${variants[variant]} ${error ? "border-red-500/50" : ""} ${className}`}
        {...props}
      />
      {helper && !error && (
        <p className="text-xs text-white/40">{helper}</p>
      )}
      {error && (
        <p className="text-xs text-red-400">{error}</p>
      )}
    </div>
  );
});

export default Input;
