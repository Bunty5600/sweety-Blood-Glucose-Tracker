import { useEffect, useState } from 'react';
import ReadingForm from '../components/ReadingForm.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { createReading, getErrorMessage, getReport } from '../services/api.js';
import { formatDate, todayString } from '../utils/dates.js';
import { SLOTS } from '../utils/slots.js';

function SummaryCard({ label, value, unit = '' }) {
  return (
    <article className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-slate-600">{label}</p>
      <p className="mt-3 text-2xl font-semibold text-slate-900">
        {value ?? '—'}{value !== null && value !== undefined && unit ? <span className="ml-1 text-sm font-medium text-slate-500">{unit}</span> : null}
      </p>
    </article>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [success, setSuccess] = useState('');
  const date = todayString();

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    getReport('daily', date)
      .then((response) => {
        if (active) setReport(response);
      })
      .catch((requestError) => {
        if (active) setError(getErrorMessage(requestError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [date, refresh]);

  async function addQuickReading(data) {
    await createReading(data);
    setSuccess('Reading added. Your dashboard is up to date.');
    setRefresh((current) => current + 1);
  }

  const recordedSlots = new Set((report?.readings ?? []).map((reading) => reading.slot));

  return (
    <section>
      <div className="mb-7">
        <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">{formatDate(date)}</p>
        <h1 className="mt-1 text-3xl font-semibold text-slate-900">Hello, {user?.name}</h1>
        <p className="mt-2 text-slate-600">Here is your glucose tracking summary for today.</p>
      </div>
      {success && <p role="status" aria-live="polite" className="mb-5 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{success}</p>}
      {error && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">
          <p role="alert">{error}</p>
          <button type="button" className="button-secondary" onClick={() => setRefresh((current) => current + 1)}>Retry</button>
        </div>
      )}
      {loading ? (
        <p role="status" className="rounded-2xl bg-white p-8 text-center text-slate-600">Loading today's summary...</p>
      ) : !error ? (
        <>
          <div className="mb-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <SummaryCard label="Highest" value={report?.highest} unit="mg/dl" />
            <SummaryCard label="Lowest" value={report?.lowest} unit="mg/dl" />
            <SummaryCard label="Average" value={report?.average === null ? null : Number(report?.average).toFixed(1)} unit="mg/dl" />
            <SummaryCard label="Readings count" value={report?.count ?? 0} />
          </div>
          <div className="mb-7 rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-lg font-semibold text-slate-900">Today's slots</h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {SLOTS.map((slot) => {
                const done = recordedSlots.has(slot.value);
                return (
                  <li key={slot.value} className="flex items-center gap-3 rounded-xl bg-slate-50 px-4 py-3">
                    <span aria-hidden="true" className={`flex h-6 w-6 items-center justify-center rounded-full text-sm ${done ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-500'}`}>
                      {done ? '✓' : '–'}
                    </span>
                    <span className="flex-1 text-sm font-medium text-slate-700">{slot.label}</span>
                    <span className={`text-xs font-semibold ${done ? 'text-emerald-800' : 'text-slate-500'}`}>{done ? 'Done' : 'Missing'}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </>
      ) : null}
      <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="mb-5 text-lg font-semibold text-slate-900">Quick add a reading</h2>
        <ReadingForm onSubmit={addQuickReading} />
      </div>
    </section>
  );
}