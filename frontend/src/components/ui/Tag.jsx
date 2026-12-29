/** Short status or attribute. `strong` is for the state that matters most. */
export default function Tag({ children, strong = false, className = "" }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 text-[13px] font-medium whitespace-nowrap ${strong ? "bg-band-tint text-band-ink" : "border border-line-strong"} ${className}`}>
      {children}
    </span>
  );
}
