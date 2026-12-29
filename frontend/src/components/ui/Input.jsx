"use client";

import { forwardRef, useId } from "react";

export const labelStyle = "block text-sm font-medium mb-1.5";
export const fieldStyle =
  "w-full px-3.5 bg-white border border-line-strong text-base text-ink placeholder:text-ink-soft transition-colors hover:border-ink-soft disabled:opacity-50";

const Input = forwardRef(function Input({
  id: givenId,
  label,
  type = "text",
  className = "",
  ...props
}, ref) {
  const autoId = useId();
  const id = givenId || autoId;

  return (
    <div>
      {label && <label htmlFor={id} className={labelStyle}>{label}</label>}
      <input ref={ref} id={id} type={type} className={`${fieldStyle} h-12 ${className}`} {...props} />
    </div>
  );
});

export default Input;
