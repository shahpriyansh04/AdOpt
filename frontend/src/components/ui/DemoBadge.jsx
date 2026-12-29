/** Marks simulated content. */
export default function DemoBadge({ children = "Demo", className = "" }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 text-xs leading-5 font-medium bg-raised text-ink border border-line-strong whitespace-nowrap ${className}`}>
      {children}
    </span>
  );
}
