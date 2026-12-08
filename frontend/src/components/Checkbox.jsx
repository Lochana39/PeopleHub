export default function Checkbox({ id, label, hint, ...props }) {
  return (
    <div className="checkbox-field">
      <label className="checkbox" htmlFor={id}>
        <input id={id} type="checkbox" {...props} />
        <span>{label}</span>
      </label>
      {hint && <p className="form-hint">{hint}</p>}
    </div>
  );
}