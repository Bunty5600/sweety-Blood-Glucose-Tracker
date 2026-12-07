export default function ConfirmDialog({ title, message, onConfirm, onCancel, busy = false }) {
  return (
    <div className="fixed inset-0 z-10 flex items-center justify-center bg-slate-950/40 p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl"
      >
        <h2 id="confirm-title" className="text-lg font-semibold text-slate-900">{title}</h2>
        <p className="mt-2 text-sm text-slate-600">{message}</p>
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" className="button-secondary" onClick={onCancel} disabled={busy}>Cancel</button>
          <button type="button" className="button-primary" onClick={onConfirm} disabled={busy}>
            {busy ? 'Please wait...' : 'Delete'}
          </button>
        </div>
      </section>
    </div>
  );
}
