import { AlertTriangle } from 'lucide-react';
import Modal from './Modal';

/** Asks the user to confirm a destructive action (delete, logout). */
export default function ConfirmDialog({ open, title = 'Are you sure?', message, confirmLabel = 'Delete', onConfirm, onCancel, loading }) {
  return (
    <Modal open={open} onClose={onCancel} title={title} size="max-w-md">
      <div className="flex gap-3">
        <div className="h-fit rounded-full bg-red-100 p-2 text-red-600 dark:bg-red-500/15 dark:text-red-400">
          <AlertTriangle size={20} />
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-300">{message}</p>
      </div>
      <div className="mt-6 flex justify-end gap-2">
        <button type="button" className="btn-secondary" onClick={onCancel} disabled={loading}>Cancel</button>
        <button type="button" className="btn-danger" onClick={onConfirm} disabled={loading}>
          {loading ? 'Please wait...' : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
