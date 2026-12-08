/** "2026-11-20T05:18:28Z" becomes the clock time in the browser's time zone, for example "10:48". */
export function formatClock(instant) {
  if (!instant) return '—';
  const date = new Date(instant);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}