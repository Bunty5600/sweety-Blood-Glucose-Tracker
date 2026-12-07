const { isFuture, isValidDateString, todayString } = require('../utils/dates');
const { isValidSlot } = require('../utils/slots');

function validateReadingInput(body, { today = todayString() } = {}) {
  const input = body && typeof body === 'object' ? body : {};

  if (
    input.value === undefined ||
    input.value === null ||
    input.value === '' ||
    (typeof input.value === 'string' && input.value.trim() === '')
  ) {
    return {
      ok: false,
      status: 400,
      message: 'Please enter a glucose value.',
    };
  }

  let value = input.value;
  if (typeof value === 'string') {
    if (!/^\d+$/.test(value)) {
      return {
        ok: false,
        status: 400,
        message: 'Value must be between 40 and 600 mg/dl.',
      };
    }

    value = Number(value);
  }

  if (
    typeof value !== 'number' ||
    !Number.isInteger(value) ||
    value < 40 ||
    value > 600
  ) {
    return {
      ok: false,
      status: 400,
      message: 'Value must be between 40 and 600 mg/dl.',
    };
  }

  if (!isValidDateString(input.date)) {
    return {
      ok: false,
      status: 400,
      message: 'Please select a valid date.',
    };
  }

  if (!isValidSlot(input.slot)) {
    return {
      ok: false,
      status: 400,
      message: 'Please select a valid time slot.',
    };
  }

  if (isFuture(input.date, today)) {
    return {
      ok: false,
      status: 400,
      message: 'Date cannot be in the future.',
    };
  }

  return {
    ok: true,
    data: { date: input.date, slot: input.slot, value },
  };
}

module.exports = { validateReadingInput };
