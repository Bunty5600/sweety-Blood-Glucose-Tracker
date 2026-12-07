import { useEffect, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getErrorMessage, listReadings } from '../services/api.js';
import { SLOTS } from '../utils/slots.js';

const COLORS = ['#047857', '#0ea5e9', '#d97706', '#db2777'];

function daysThroughDate(date) {
  const [year, month, day] = date.split('-').map(Number);
  return Math.min(day, new Date(Date.UTC(year, month, 0)).getUTCDate());
}

export default function GlucoseChart({ date }) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const from = `${date.slice(0, 7)}-01`;
        const readings = [];
        let page = 1;
        let totalPages = 1;
        do {
          const result = await listReadings({ from, to: date, page, limit: 100 });
          readings.push(...result.data);
          totalPages = result.totalPages;
          page += 1;
        } while (active && page <= totalPages);

        if (!active) return;
        const points = Array.from({ length: daysThroughDate(date) }, (_, index) => ({
          day: index + 1,
          MORNING: null,
          AFTER_BREAKFAST: null,
          AFTER_LUNCH: null,
          AFTER_DINNER: null,
        }));
        for (const reading of readings) {
          const day = Number(reading.date.slice(8, 10));
          if (points[day - 1]) points[day - 1][reading.slot] = reading.value;
        }
        setData(readings.length ? points : []);
      } catch (requestError) {
        if (active) setError(getErrorMessage(requestError));
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [date, retry]);

  return (
    <section className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-5">
        <h2 className="text-lg font-semibold text-slate-900">This month</h2>
        <p className="mt-1 text-sm text-slate-600">Daily readings by time slot</p>
      </div>
      {loading ? (
        <p role="status" className="py-10 text-center text-slate-600">Loading chart...</p>
      ) : error ? (
        <div className="py-8 text-center">
          <p role="alert" className="text-sm text-red-800">{error}</p>
          <button type="button" className="button-secondary mt-3" onClick={() => setRetry((current) => current + 1)}>Retry</button>
        </div>
      ) : data.length === 0 ? (
        <p className="py-10 text-center text-slate-600">No readings this month yet.</p>
      ) : (
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 12, bottom: 8, left: 0 }}>
              <CartesianGrid stroke="#e8eee9" strokeDasharray="3 3" />
              <XAxis dataKey="day" tickLine={false} axisLine={false} />
              <YAxis unit=" mg/dl" width={76} tickLine={false} axisLine={false} />
              <Tooltip formatter={(value) => [`${value} mg/dl`, '']} />
              <Legend formatter={(value) => SLOTS.find((slot) => slot.value === value)?.label ?? value} />
              {SLOTS.map((slot, index) => (
                <Line
                  key={slot.value}
                  type="monotone"
                  dataKey={slot.value}
                  name={slot.value}
                  stroke={COLORS[index]}
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  activeDot={{ r: 5 }}
                  connectNulls
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
