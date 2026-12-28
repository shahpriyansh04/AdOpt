/** Inline message for errors and confirmations. */
export default function Notice({ children, tone = "error", className = "" }) {
  const tones = {
    error: "bg-danger-soft border-danger/40 text-danger",
    success: "bg-success-soft border-success/40 text-success",
  };
  return (
    <p role={tone === "error" ? "alert" : "status"} className={`px-4 py-3 rounded-[min(var(--panel-radius),16px)] border text-sm ${tones[tone]} ${className}`}>
      {children}
    </p>
  );
}
