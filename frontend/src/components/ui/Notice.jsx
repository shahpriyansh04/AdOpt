/** Inline message for errors and confirmations. */
export default function Notice({ children, tone = "error", className = "" }) {
  const tones = {
    error: "bg-red-500/10 border-red-500/20 text-red-400",
    success: "bg-green-500/10 border-green-500/20 text-green-400",
  };
  return (
    <p role={tone === "error" ? "alert" : "status"} className={`p-4 rounded-2xl border text-sm ${tones[tone]} ${className}`}>
      {children}
    </p>
  );
}
