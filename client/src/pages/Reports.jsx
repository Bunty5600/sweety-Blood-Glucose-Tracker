import { lazy, Suspense, useEffect, useState } from 'react';
import { getErrorMessage, getReport } from '../services/api.js';
import { formatDate, todayString } from '../utils/dates.js';
import { SLOTS } from '../utils/slots.js';

const TABS = [
  { type: 'daily', label: 'Daily' },
  { type: 'month-to-date', label: 'Month-to-date' },
  { type: 'monthly', label: 'Previous month' },
];
const GlucoseChart = lazy(() => import('../components/GlucoseChart.jsx'));

function StatCard({ title, value, unit = '' }) {
  return (
    <article className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-slate-600">{title}</p>
      <p className="mt-3 text-2xl font-semibold text-slate-900">
        {value ?? '—'}{value !== null && value !== undefined && unit ? <span className="ml-1 text-sm font-medium text-slate-500">{unit}</span> : null}
      </p>
    </article>
  );
}

export default function Reports() {
  const [type, setType] = useState('daily');
  const [date, setDate] = useState(todayString());
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setReport(null);
    getReport(type, date)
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
  }, [type, date, retry]);

  return (
    <section>
      <div className="mb-7">
        <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Understand your history</p>
        <h1 className="mt-1 text-3xl font-semibold text-slate-900">Reports</h1>
      </div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-5">
        <div className="field w-full max-w-xs">
          <label htmlFor="report-date">Select a date</label>
          <input id="report-date" type="date" max={todayString()} value={date} onChange={(event) => setDate(event.target.value)} />
        </div>
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Report period">
          {TABS.map((tab) => (
            <button
              key={tab.type}
              type="button"
              role="tab"
              aria-selected={type === tab.type}
              className={type === tab.type ? 'button-primary' : 'button-secondary'}
              onClick={() => setType(tab.type)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>
      {loading ? (
        <p role="status" className="rounded-2xl bg-white p-10 text-center text-slate-600">Loading report...</p>
      ) : error ? (
        <div className="rounded-2xl bg-white p-10 text-center">
          <p role="alert" className="text-red-800">{error}</p>
          <button type="button" className="button-secondary mt-4" onClick={() => setRetry((current) => current + 1)}>Retry</button>
        </div>
      ) : report ? (
        <>
          <p className="mb-5 text-sm text-slate-600">
            {formatDate(report.range.start)}{report.range.start !== report.range.end ? ` – ${formatDate(report.range.end)}` : ''}
          </p>
          {report.count === 0 ? (
            <p className="mb-6 rounded-2xl border border-dashed border-slate-300 bg-white p-7 text-center text-slate-600">
              No readings for this period yet.
            </p>
          ) : (
            <>
              <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard title="Highest" value={report.highest} unit="mg/dl" />
                <StatCard title="Lowest" value={report.lowest} unit="mg/dl" />
                <StatCard title="Average" value={Number(report.average).toFixed(1)} unit="mg/dl" />
                <StatCard title="Readings count" value={report.count} />
              </div>
              {type === 'daily' && (
                <div className="mb-6 rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm sm:p-6">
                  <h2 className="mb-4 text-lg font-semibold text-slate-900">Readings for the day</h2>
                  <ul className="divide-y divide-slate-100">
                    {report.readings.map((reading) => (
                      <li key={reading.id} className="flex items-center justify-between gap-4 py-3">
                        <span className="text-slate-700">{SLOTS.find((slot) => slot.value === reading.slot)?.label ?? reading.slotLabel}</span>
                        <span className="font-semibold text-slate-900">{reading.value} mg/dl</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
          <Suspense fallback={<p role="status" className="rounded-2xl bg-white p-8 text-center text-slate-600">Loading chart...</p>}>
            <GlucoseChart date={date} />
          </Suspense>
        </>
      ) : null}
    </section>
  );
}