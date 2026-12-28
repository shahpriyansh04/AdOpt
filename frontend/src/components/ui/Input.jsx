"use client";

import { forwardRef, useId } from "react";

const Input = forwardRef(function Input({
  id: givenId,
  label,
  type = "text",
  placeholder,
  helper,
  error,
  variant = "default",
  className = "",
  ...props
}, ref) {
  const autoId = useId();
  const id = givenId || autoId;
  const variants = {
    default: "w-full py-4 px-5 rounded-2xl bg-[rgba(250,246,241,0.03)] border border-[rgba(250,246,241,0.08)] text-[#faf6f1] text-base placeholder:text-white/35 transition-all duration-300 focus:outline-none focus:border-[rgba(232,168,124,0.4)] focus:shadow-[0_0_0_4px_rgba(232,168,124,0.1),0_0_20px_rgba(232,168,124,0.1)]",
    command: "w-full py-5 px-0 bg-transparent border-0 border-b border-[rgba(250,246,241,0.1)] text-[#faf6f1] text-lg placeholder:text-white/30 focus:outline-none focus:border-b-[rgba(232,168,124,0.5)]",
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
