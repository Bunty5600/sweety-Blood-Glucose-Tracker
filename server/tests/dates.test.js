const {
  firstOfMonth,
  isFuture,
  isValidDateString,
  previousDayString,
  previousMonthRange,
  toDbDate,
} = require('../src/utils/dates');

describe('date helpers', () => {
  test.each([
    ['2026-10-15', { start: '2026-09-01', end: '2026-09-30' }],
    ['2027-01-15', { start: '2026-12-01', end: '2026-12-31' }],
    ['2028-03-10', { start: '2028-02-01', end: '2028-02-29' }],
  ])('returns the previous month for %s', (date, expectedRange) => {
    expect(previousMonthRange(date)).toEqual(expectedRange);
  });

  test.each(['2026-02-30', 'abc', '2026-1-5'])(
    'rejects invalid date %s',
    (date) => {
      expect(isValidDateString(date)).toBe(false);
    },
  );

  test('accepts a real leap-day date', () => {
    expect(isValidDateString('2028-02-29')).toBe(true);
  });

  test('compares date strings for future dates', () => {
    expect(isFuture('2026-06-02', '2026-06-01')).toBe(true);
    expect(isFuture('2026-06-01', '2026-06-01')).toBe(false);
    expect(isFuture('2026-05-31', '2026-06-01')).toBe(false);
  });

  test('returns the first day of the month', () => {
    expect(firstOfMonth('2026-10-15')).toBe('2026-10-01');
  });

  test.each([
    ['2026-06-02', '2026-06-01'],
    ['2026-06-01', '2026-05-31'],
    ['2028-03-01', '2028-02-29'],
    ['2027-01-01', '2026-12-31'],
  ])('returns the day before %s', (date, previousDay) => {
    expect(previousDayString(date)).toBe(previousDay);
  });

  test('converts a date string to UTC midnight', () => {
    expect(toDbDate('2026-10-15').toISOString()).toBe(
      '2026-10-15T00:00:00.000Z',
    );
  });
});
