import { LoaderCircle } from 'lucide-react';

export default function Button({
  variant = 'primary',
  icon: Icon,
  loading = false,
  disabled = false,
  type = 'button',
  className = '',
  children,
  ...props
}) {
  return (
    <button
      type={type}
      className={`btn btn-${variant} ${className}`.trim()}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <LoaderCircle size={18} className="spin" /> : Icon && <Icon size={18} />}
      {children}
    </button>
  );
}