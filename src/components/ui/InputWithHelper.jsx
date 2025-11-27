export default function InputWithHelper({
  id,
  label,
  type = "text",
  placeholder,
  helper,
  value,
  onChange,
}) {
  return (
    <div className="space-y-2">
      {label && (
        <label htmlFor={id} className="text-sm text-white/80">
          {label}
        </label>
      )}
      <input
        id={id}
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        className="input"
      />
      {helper && <p className="helper">{helper}</p>}
    </div>
  );
}

