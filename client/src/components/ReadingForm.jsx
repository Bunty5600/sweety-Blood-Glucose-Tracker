import { useEffect, useState } from 'react';
import { getErrorMessage } from '../services/api.js';
import { todayString } from '../utils/dates.js';
import { SLOTS } from '../utils/slots.js';
import { validateReadingForm } from '../utils/validateReading.js';

export default function ReadingForm({
  initialValues,
  onSubmit,
  submitLabel = 'Add reading',
  onCancel,
  serverError = '',
}) {
  const [values, setValues] = useState({
    date: initialValues?.date ?? todayString(),
    slot: initialValues?.slot ?? 'MORNING',
    value: initialValues?.value === undefined ? '' : String(initialValues.value),
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setValues({
      date: initialValues?.date ?? todayString(),
      slot: initialValues?.slot ?? 'MORNING',
      value: initialValues?.value === undefined ? '' : String(initialValues.value),
    });
    setError('');
  }, [initialValues]);

  async function handleSubmit(event) {
    event.preventDefault();
    const validationError = validateReadingForm(values);
    if (validationError) {
      setError(validationError);
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      await onSubmit({ ...values, value: Number(values.value) });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  const visibleError = error || serverError;

  return (
    <form className="grid gap-4" onSubmit={handleSubmit} noValidate>
      {visibleError && <div role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">{visibleError}</div>}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="field">
          <label htmlFor="reading-date">Date</label>
          <input
            id="reading-date"
            name="date"
            type="date"
            max={todayString()}
            required
            value={values.date}
            onChange={(event) => setValues({ ...values, date: event.target.value })}
          />
        </div>
        <div className="field">
          <label htmlFor="reading-slot">Time slot</label>
          <select
            id="reading-slot"
            name="slot"
            required
            value={values.slot}
            onChange={(event) => setValues({ ...values, slot: event.target.value })}
          >
            {SLOTS.map((slot) => <option key={slot.value} value={slot.value}>{slot.label}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="reading-value">Glucose value (mg/dl)</label>
          <input
            id="reading-value"
            name="value"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            required
            value={values.value}
            onChange={(event) => setValues({ ...values, value: event.target.value })}
          />
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        <button className="button-primary" type="submit" disabled={submitting}>
          {submitting ? 'Please wait...' : submitLabel}
        </button>
        {onCancel && <button className="button-secondary" type="button" onClick={onCancel} disabled={submitting}>Cancel</button>}
      </div>
    </form>
  );
}
