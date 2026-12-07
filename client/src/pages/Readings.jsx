import { useEffect, useState } from 'react';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import ReadingForm from '../components/ReadingForm.jsx';
import { createReading, deleteReading, getErrorMessage, listReadings, updateReading } from '../services/api.js';
import { formatDate } from '../utils/dates.js';
import { SLOTS } from '../utils/slots.js';

export default function Readings() {
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);
  const [result, setResult] = useState({ data: [], page: 1, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    listReadings({ page, limit: 10 })
      .then((response) => {
        if (active) setResult(response);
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
  }, [page, reload]);

  async function addReading(data) {
    await createReading(data);
    setSuccess('Reading added successfully.');
    setError('');
    setEditing(null);
    if (page !== 1) setPage(1);
    else setReload((current) => current + 1);
  }

  async function saveEdit(data) {
    await updateReading(editing.id, data);
    setEditing(null);
    setSuccess('Reading updated successfully.');
    setError('');
    setReload((current) => current + 1);
  }

  async function confirmDelete() {
    setDeleteBusy(true);
    try {
      await deleteReading(deleting.id);
      setDeleting(null);
      setSuccess('Reading deleted successfully.');
      setError('');
      if (result.data.length === 1 && page > 1) {
        setPage(page - 1);
      } else {
        setReload((current) => current + 1);
      }
    } catch (requestError) {
      setError(getErrorMessage(requestError));
      setDeleting(null);
    } finally {
      setDeleteBusy(false);
    }
  }

  return (
    <section>
      <div className="mb-7">
        <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Your tracker</p>
        <h1 className="mt-1 text-3xl font-semibold text-slate-900">Readings</h1>
      </div>
      {success && <p role="status" aria-live="polite" className="mb-5 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{success}</p>}
      {error && (
        <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">
          <span>{error}</span>
          <button type="button" className="button-secondary" onClick={() => setReload((current) => current + 1)}>Retry</button>
        </div>
      )}
      <div className="mb-8 rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="mb-5 text-lg font-semibold text-slate-900">Add a reading</h2>
        <ReadingForm onSubmit={addReading} />
      </div>

      {editing && (
        <div className="mb-8 rounded-2xl border border-amber-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="mb-5 text-lg font-semibold text-slate-900">Edit reading</h2>
          <ReadingForm
            key={editing.id}
            initialValues={editing}
            submitLabel="Save changes"
            onSubmit={saveEdit}
            onCancel={() => setEditing(null)}
          />
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="font-semibold text-slate-900">Reading history</h2>
        </div>
        {loading ? (
          <p role="status" className="p-8 text-center text-slate-600">Loading readings...</p>
        ) : error ? (
          <p className="p-8 text-center text-slate-600">Reading history could not be loaded. Use Retry above.</p>
        ) : result.total === 0 ? (
          <p className="p-8 text-center text-slate-600">No readings yet. Add your first one above.</p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] border-collapse text-left text-sm">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th scope="col" className="px-5 py-3 font-semibold">Date</th>
                    <th scope="col" className="px-5 py-3 font-semibold">Time slot</th>
                    <th scope="col" className="px-5 py-3 font-semibold">Value</th>
                    <th scope="col" className="px-5 py-3 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {result.data.map((reading) => (
                    <tr key={reading.id}>
                      <td className="px-5 py-4 text-slate-700">{formatDate(reading.date)}</td>
                      <td className="px-5 py-4 text-slate-700">{SLOTS.find((slot) => slot.value === reading.slot)?.label ?? reading.slotLabel}</td>
                      <td className="px-5 py-4 font-medium text-slate-900">{reading.value} mg/dl</td>
                      <td className="px-5 py-4">
                        <div className="flex gap-2">
                          <button type="button" className="button-secondary" onClick={() => setEditing(reading)}>Edit</button>
                          <button type="button" className="button-secondary text-red-700" onClick={() => setDeleting(reading)}>Delete</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-4">
              <button type="button" className="button-secondary" onClick={() => setPage((current) => current - 1)} disabled={page <= 1}>Previous</button>
              <span className="text-sm text-slate-600">Page {page} of {result.totalPages}</span>
              <button type="button" className="button-secondary" onClick={() => setPage((current) => current + 1)} disabled={page >= result.totalPages}>Next</button>
            </div>
          </>
        )}
      </div>
      {deleting && (
        <ConfirmDialog
          title="Delete this reading?"
          message={`Remove the ${SLOTS.find((slot) => slot.value === deleting.slot)?.label ?? deleting.slot} reading from ${formatDate(deleting.date)}?`}
          onConfirm={confirmDelete}
          onCancel={() => setDeleting(null)}
          busy={deleteBusy}
        />
      )}
    </section>
  );
}