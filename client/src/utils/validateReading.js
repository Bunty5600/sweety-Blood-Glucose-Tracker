import { isValidDateString, todayString } from './dates.js';
import { SLOTS } from './slots.js';

export function validateReadingForm({ date, slot, value }) {
  if (
    value === undefined ||
    value === null ||
    value === '' ||
    (typeof value === 'string' && value.trim() === '')
  ) {
    return 'Please enter a glucose value.';
  }

  const cleanInteger =
    (typeof value === 'string' && /^\d+$/.test(value)) ||
    (typeof value === 'number' && Number.isInteger(value));
  const numericValue = Number(value);
  if (!cleanInteger || numericValue < 40 || numericValue > 600) {
    return 'Value must be between 40 and 600 mg/dl.';
  }

  if (!isValidDateString(date)) {
    return 'Please select a valid date.';
  }

  if (!SLOTS.some((item) => item.value === slot)) {
    return 'Please select a valid time slot.';
  }

  if (date > todayString()) {
    return 'Date cannot be in the future.';
  }

  return null;
}
