"use client";

import { useId } from "react";

export default function Slider({ label, min = 0, max = 100, step = 1, value, onChange, ...props }) {
  const id = useId();
  const filled = ((value - min) / (max - min)) * 100;

  return (
    <div>
      <div className="flex items-center justify-between text-sm">
        <label htmlFor={id} className="font-medium">{label}</label>
        <span className="text-ink-soft">{value}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={onChange}
        className="slider"
        style={{ "--filled": `${filled}%` }}
        {...props}
      />
    </div>
  );
}
