import { formatDate } from './format';

/** "20 Nov 2026" for one day, "20 Nov 2026 – 22 Nov 2026" for several. */
export function formatRange(start, end) {
  return start === end ? formatDate(start) : `${formatDate(start)} – ${formatDate(end)}`;
}

/** "Annual Leave for 01 Dec 2026 – 03 Dec 2026 (3 working days)" */
export function summarize(request) {
  const days = `${request.days} working day${request.days === 1 ? '' : 's'}`;
  return `${request.leaveTypeName} for ${formatRange(request.startDate, request.endDate)} (${days})`;
}