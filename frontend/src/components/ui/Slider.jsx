"use client";

import { forwardRef, useId } from "react";

const Slider = forwardRef(function Slider({
  id: givenId,
  label,
  min = 0,
  max = 100,
  step = 1,
  value,
  onChange,
  showValue = true,
  className = "",
  ...props
}, ref) {
  const autoId = useId();
  const id = givenId || autoId;
  const percentage = ((value - min) / (max - min)) * 100;

  return (
    <div className={`space-y-3 ${className}`}>
      {(label || showValue) && (
        <div className="flex items-center justify-between">
          {label && (
            <label htmlFor={id} className="text-xs font-medium uppercase tracking-[0.08em] text-white/50">
              {label}
            </label>
          )}
          {showValue && (
            <span className="text-sm text-white/60">{value}</span>
          )}
        </div>
      )}
      <div className="relative h-2">
        <div className="absolute inset-0 rounded-full bg-white/10" />
        <div 
          className="absolute left-0 top-0 h-full rounded-full bg-gradient-to-r from-[#c47f50] to-[#e8a87c]"
          style={{ width: `${percentage}%` }}
        />
        <input
          ref={ref}
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={onChange}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          {...props}
        />
        <div 
          className="absolute top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-white shadow-lg pointer-events-none"
          style={{ left: `calc(${percentage}% - 8px)` }}
        />
      </div>
    </div>
  );
});

export default Slider;
