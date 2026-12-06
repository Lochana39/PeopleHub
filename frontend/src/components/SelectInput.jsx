export default function SelectInput({ options, placeholder, invalid = false, className = '', ...props }) {
  return (
    <select
      className={`input select ${invalid ? 'input-invalid' : ''} ${className}`.trim()}
      aria-invalid={invalid || undefined}
      {...props}
    >
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((option) => (
        <option key={option.value} value={option.value}>{option.label}</option>
      ))}
    </select>
  );
}