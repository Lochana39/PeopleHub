const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2026-11-20" becomes "20 Nov 2026". */
export function formatDate(isoDate) {
  if (!isoDate) return '—';
  const [year, month, day] = String(isoDate).slice(0, 10).split('-').map(Number);
  if (!year || !month || !day) return '—';
  return `${String(day).padStart(2, '0')} ${MONTHS[month - 1]} ${year}`;
}

/** "2026-11-20T09:25:00" becomes "09:25". */
export function formatTime(localDateTime) {
  if (!localDateTime) return '—';
  const match = /T(\d{2}):(\d{2})/.exec(localDateTime);
  return match ? `${match[1]}:${match[2]}` : '—';
}

export function formatMinutes(minutes) {
  if (minutes === null || minutes === undefined) return '—';
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return `${hours}h ${String(rest).padStart(2, '0')}m`;
}