function isValidDateString(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function todayString() {
  return new Date().toISOString().slice(0, 10);
}

function isFuture(dateStr, today = todayString()) {
  return dateStr > today;
}

function firstOfMonth(dateStr) {
  return `${dateStr.slice(0, 7)}-01`;
}

function previousMonthRange(dateStr) {
  const [year, month] = dateStr.split('-').map(Number);
  const previousYear = month === 1 ? year - 1 : year;
  const previousMonth = month === 1 ? 12 : month - 1;
  const daysInMonth = [
    31,
    previousYear % 4 === 0 &&
    (previousYear % 100 !== 0 || previousYear % 400 === 0)
      ? 29
      : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ][previousMonth - 1];
  const yearString = String(previousYear).padStart(4, '0');
  const monthString = String(previousMonth).padStart(2, '0');

  return {
    start: `${yearString}-${monthString}-01`,
    end: `${yearString}-${monthString}-${String(daysInMonth).padStart(2, '0')}`,
  };
}

function previousDayString(dateStr) {
  const day = Number(dateStr.slice(8, 10));
  if (day > 1) {
    return `${dateStr.slice(0, 8)}${String(day - 1).padStart(2, '0')}`;
  }

  return previousMonthRange(dateStr).end;
}

function toDbDate(dateStr) {
  return new Date(`${dateStr}T00:00:00.000Z`);
}

module.exports = {
  firstOfMonth,
  isFuture,
  isValidDateString,
  previousDayString,
  previousMonthRange,
  toDbDate,
  todayString,
};
