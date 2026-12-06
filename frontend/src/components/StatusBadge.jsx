const VARIANTS = {
  ACTIVE: 'success', APPROVED: 'success', PRESENT: 'success',
  PENDING: 'warning', HALF_DAY: 'warning', LATE: 'warning',
  REJECTED: 'danger', ABSENT: 'danger',
  INACTIVE: 'neutral', CANCELLED: 'neutral',
};

export default function StatusBadge({ status }) {
  if (!status) return null;
  const label = status.replace(/_/g, ' ').toLowerCase();
  return (
    <span className={`badge badge-${VARIANTS[status] ?? 'neutral'}`} style={{ textTransform: 'capitalize' }}>
      {label}
    </span>
  );
}