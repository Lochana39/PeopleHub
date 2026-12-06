/** A bar showing used days (solid) and pending days (light) out of the total. */
export default function ProgressBar({ used = 0, pending = 0, max, label }) {
  const percent = (value) => (max > 0 ? Math.min(100, (value / max) * 100) : 0);
  const usedPercent = percent(used);
  const pendingPercent = Math.min(percent(pending), 100 - usedPercent);

  return (
    <div
      className="progress"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={used + pending}
    >
      <div className="progress-used" style={{ width: `${usedPercent}%` }} />
      <div className="progress-pending" style={{ width: `${pendingPercent}%` }} />
    </div>
  );
}