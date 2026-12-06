import { addDays, isWeekend } from './dates';

const MAX_DAYS_CHECKED = 400;

/**
 * Working days from start to end (both included), skipping weekends and the given holidays.
 * This is only a preview for the form: the server does the official count.
 */
export function countWorkingDays(start, end, holidayDates = []) {
  if (!start || !end || start > end) return 0;

  const holidays = new Set(holidayDates);
  let count = 0;
  let day = start;
  for (let checked = 0; day <= end && checked < MAX_DAYS_CHECKED; checked += 1) {
    if (!isWeekend(day) && !holidays.has(day)) {
      count += 1;
    }
    day = addDays(day, 1);
  }
  return count;
}