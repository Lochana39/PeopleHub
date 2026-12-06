const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const pad = (value) => String(value).padStart(2, '0');

function parts(iso) {
  const [year, month, day] = String(iso).slice(0, 10).split('-').map(Number);
  return { year, month, day };
}

/** Today in the browser's time zone, as "2026-11-20". */
export function todayIso() {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** The current month as "2026-11". */
export function currentMonth() {
  return todayIso().slice(0, 7);
}

/** Adds days to an ISO date. It works in UTC, so daylight saving can never shift the result. */
export function addDays(iso, days) {
  const { year, month, day } = parts(iso);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

/** "2026-11" becomes "2026-11-30". */
export function lastDayOfMonth(month) {
  const { year, month: monthNumber } = parts(`${month}-01`);
  const last = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  return `${month}-${pad(last)}`;
}

/** "2026-11" becomes "November 2026". */
export function monthLabel(month) {
  const { year, month: monthNumber } = parts(`${month}-01`);
  return `${MONTH_NAMES[monthNumber - 1]} ${year}`;
}

export function weekdayName(iso) {
  const { year, month, day } = parts(iso);
  return WEEKDAY_NAMES[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
}

export function isWeekend(iso) {
  const { year, month, day } = parts(iso);
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return weekday === 0 || weekday === 6;
}