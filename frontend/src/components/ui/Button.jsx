export default function Button({ children, className = "", ...props }) {
  return (
    <button className={`btn-primary overflow-hidden ${className}`} {...props}>
      <span>{children}</span>
    </button>
  );
}

