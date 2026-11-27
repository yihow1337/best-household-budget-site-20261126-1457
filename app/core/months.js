// Month arithmetic on plain strings: a month key is "YYYY-MM" and a day is "YYYY-MM-DD", so nothing depends on
// the browser's time zone.

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function monthOf(day) {
  return day.slice(0, 7);
}

export function monthLabel(month) {
  const [year, index] = month.split('-');
  return `${MONTH_NAMES[Number(index) - 1]} ${year}`;
}

export function shortMonthLabel(month) {
  const [year, index] = month.split('-');
  return `${MONTH_NAMES[Number(index) - 1].slice(0, 3)} ${year.slice(2)}`;
}

export function shiftMonth(month, step) {
  const [year, index] = month.split('-').map(Number);
  const total = year * 12 + (index - 1) + step;
  return `${String(Math.floor(total / 12)).padStart(4, '0')}-${String((total % 12) + 1).padStart(2, '0')}`;
}

export function monthRange(endMonth, count) {
  const months = [];
  for (let back = count - 1; back >= 0; back -= 1) months.push(shiftMonth(endMonth, -back));
  return months;
}

export function daysInMonth(month) {
  const [year, index] = month.split('-').map(Number);
  return new Date(Date.UTC(year, index, 0)).getUTCDate();
}

/** 0 = Monday … 6 = Sunday, so a calendar grid can start the week on Monday. */
export function firstWeekdayOfMonth(month) {
  const [year, index] = month.split('-').map(Number);
  return (new Date(Date.UTC(year, index - 1, 1)).getUTCDay() + 6) % 7;
}

export function dayIn(month, dayNumber) {
  return `${month}-${String(Math.min(dayNumber, daysInMonth(month))).padStart(2, '0')}`;
}

export function dayLabel(day) {
  const [, index, date] = day.split('-');
  return `${Number(date)} ${MONTH_NAMES[Number(index) - 1].slice(0, 3)}`;
}

export function weekdayLabel(day) {
  const [year, index, date] = day.split('-').map(Number);
  return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date(Date.UTC(year, index - 1, date)).getUTCDay()];
}
