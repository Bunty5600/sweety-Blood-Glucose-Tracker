import { describe, expect, it } from 'vitest';
import { formatDate, todayString } from '../src/utils/dates.js';

describe('date utilities', () => {
  it('returns today as a UTC YYYY-MM-DD string', () => {
    expect(todayString()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('formats plain date strings without timezone parsing', () => {
    expect(formatDate('2026-10-15')).toBe('15 Oct 2026');
    expect(formatDate('2026-01-05')).toBe('5 Jan 2026');
  });
});
