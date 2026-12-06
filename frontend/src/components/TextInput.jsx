export default function TextInput({ invalid = false, className = '', ...props }) {
  return (
    <input
      className={`input ${invalid ? 'input-invalid' : ''} ${className}`.trim()}
      aria-invalid={invalid || undefined}
      {...props}
    />
  );
}