const { validateReadingInput } = require('../src/validators/readingValidators');

const validInput = {
  date: '2026-10-15',
  slot: 'MORNING',
  value: 120,
};

describe('validateReadingInput', () => {
  test.each([undefined, null, '', '  \t'])(
    'requires a glucose value (%s)',
    (value) => {
      expect(
        validateReadingInput({ ...validInput, value }, { today: '2026-10-15' }),
      ).toEqual({
        ok: false,
        status: 400,
        message: 'Please enter a glucose value.',
      });
    },
  );

  test.each([39, 601, 120.5, '120.5', '12e1', 'abc', NaN, Infinity, true])(
    'rejects invalid glucose value %s',
    (value) => {
      expect(
        validateReadingInput({ ...validInput, value }, { today: '2026-10-15' }),
      ).toEqual({
        ok: false,
        status: 400,
        message: 'Value must be between 40 and 600 mg/dl.',
      });
    },
  );

  test.each([40, 600, '120'])('accepts glucose value %s', (value) => {
    expect(
      validateReadingInput({ ...validInput, value }, { today: '2026-10-15' }),
    ).toEqual({
      ok: true,
      data: { date: validInput.date, slot: validInput.slot, value: Number(value) },
    });
  });

  test.each(['', '2026-02-30', '2026-1-5'])(
    'rejects invalid date %s',
    (date) => {
      expect(
        validateReadingInput({ ...validInput, date }, { today: '2026-10-15' }),
      ).toEqual({
        ok: false,
        status: 400,
        message: 'Please select a valid date.',
      });
    },
  );

  test('rejects a missing or invalid slot', () => {
    expect(
      validateReadingInput({ ...validInput, slot: undefined }, {
        today: '2026-10-15',
      }),
    ).toMatchObject({
      ok: false,
      message: 'Please select a valid time slot.',
    });
    expect(
      validateReadingInput({ ...validInput, slot: 'MIDNIGHT' }, {
        today: '2026-10-15',
      }),
    ).toMatchObject({
      ok: false,
      message: 'Please select a valid time slot.',
    });
  });

  test('rejects a future date', () => {
    expect(
      validateReadingInput({ ...validInput, date: '2026-10-16' }, {
        today: '2026-10-15',
      }),
    ).toMatchObject({
      ok: false,
      message: 'Date cannot be in the future.',
    });
  });

  test('reports value errors before date errors', () => {
    expect(
      validateReadingInput({ slot: 'MORNING', date: '2030-01-01' }, {
        today: '2026-10-15',
      }),
    ).toMatchObject({
      ok: false,
      message: 'Please enter a glucose value.',
    });
  });
});
