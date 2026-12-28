/** Marks simulated content. */
export default function DemoBadge({ children = "Demo", className = "" }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-control text-xs font-medium bg-raised border border-line-strong text-ink whitespace-nowrap ${className}`}>
      {children}
    </span>
  );
}
