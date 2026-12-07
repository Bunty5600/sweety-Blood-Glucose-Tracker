import { describe, expect, it } from 'vitest';
import { todayString } from '../src/utils/dates.js';
import { validateReadingForm } from '../src/utils/validateReading.js';

const valid = { date: todayString(), slot: 'MORNING', value: '120' };

describe('validateReadingForm', () => {
  it('requires a value', () => {
    expect(validateReadingForm({ ...valid, value: '' })).toBe('Please enter a glucose value.');
  });

  it.each([
    ['39', 'Value must be between 40 and 600 mg/dl.'],
    ['40', null],
    ['600', null],
    ['601', 'Value must be between 40 and 600 mg/dl.'],
    ['120.5', 'Value must be between 40 and 600 mg/dl.'],
    ['abc', 'Value must be between 40 and 600 mg/dl.'],
    ['1e2', 'Value must be between 40 and 600 mg/dl.'],
  ])('validates value %s', (value, message) => {
    expect(validateReadingForm({ ...valid, value })).toBe(message);
  });

  it('checks date and slot before future dates', () => {
    expect(validateReadingForm({ ...valid, date: '' })).toBe('Please select a valid date.');
    expect(validateReadingForm({ ...valid, slot: '' })).toBe('Please select a valid time slot.');
    expect(validateReadingForm({ ...valid, date: '2999-01-01' })).toBe('Date cannot be in the future.');
  });
});
