export default function GlassCard({ className = "", children }) {
  return (
    <div className={`glass rounded-2xl p-6 shadow-2xl ${className}`}>{children}</div>
  );
}

