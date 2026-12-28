/** Marks simulated content. */
export default function DemoBadge({ children = "Demo", className = "" }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#252230] border border-[rgba(199,184,234,0.4)] text-[#c7b8ea] whitespace-nowrap ${className}`}>
      {children}
    </span>
  );
}
