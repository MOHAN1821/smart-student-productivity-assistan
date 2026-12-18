import { useEffect, useState } from 'react';
import Modal from './Modal';
import { CATEGORIES, PRIORITIES } from '../utils/constants';
import { dueStr, todayStr } from '../utils/date';

const emptyForm = (defaults = {}) => ({
  title: '',
  description: '',
  priority: 'Medium',
  category: 'Other',
  dueDate: todayStr(),
  type: 'task',
  startTime: '',
  duration: '',
  ...defaults,
});

/**
 * Create / edit form for tasks and study sessions.
 * - task:     pass an existing task to edit it, or null to create
 * - defaults: initial values for a new item (e.g. { type: 'study', dueDate })
 * - onSubmit: async (data) => void; should throw on failure so field errors can be shown
 */
export default function TaskFormModal({ open, onClose, task, defaults, onSubmit }) {
  const [form, setForm] = useState(emptyForm());
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const isEdit = Boolean(task);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(
      task
        ? emptyForm({
            title: task.title,
            description: task.description || '',
            priority: task.priority,
            category: task.category,
            dueDate: dueStr(task.dueDate),
            type: task.type || 'task',
            startTime: task.startTime || '',
            duration: task.duration || '',
          })
        : emptyForm(defaults)
    );
    // Reset only when the modal opens or the edited task changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, task]);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  // Client-side checks mirror the backend rules, so most mistakes are caught before a request.
  const validate = () => {
    const errs = {};
    if (!form.title.trim()) errs.title = 'Title is required';
    else if (form.title.length > 100) errs.title = 'Title cannot exceed 100 characters';
    if (form.description.length > 1000) errs.description = 'Description cannot exceed 1000 characters';
    if (!form.dueDate) errs.dueDate = 'Due date is required';
    if (form.duration !== '' && (Number(form.duration) < 5 || Number(form.duration) > 720)) {
      errs.duration = 'Duration must be 5-720 minutes';
    }
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSaving(true);
    try {
      await onSubmit({
        ...form,
        title: form.title.trim(),
        description: form.description.trim(),
        // Time and duration only apply to study sessions.
        startTime: form.type === 'study' ? form.startTime : '',
        duration: form.type === 'study' && form.duration !== '' ? Number(form.duration) : null,
      });
      onClose();
    } catch (err) {
      if (err.fieldErrors) setErrors(err.fieldErrors);
    } finally {
      setSaving(false);
    }
  };

  const isStudy = form.type === 'study';

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? 'Edit item' : isStudy ? 'New study session' : 'New task'}>
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="grid grid-cols-2 gap-2 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
          {[
            ['task', 'Task'],
            ['study', 'Study session'],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setForm((f) => ({ ...f, type: value, category: value === 'study' && f.category === 'Other' ? 'Study' : f.category }))}
              className={`rounded-md py-1.5 text-sm font-medium transition ${
                form.type === value ? 'bg-white shadow-sm dark:bg-slate-900' : 'text-slate-500'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div>
          <label className="label" htmlFor="title">Title *</label>
          <input id="title" className={`input ${errors.title ? 'input-error' : ''}`} value={form.title} onChange={set('title')} placeholder={isStudy ? 'e.g. Revise Operating Systems' : 'e.g. Submit DBMS assignment'} autoFocus />
          {errors.title && <p className="field-error">{errors.title}</p>}
        </div>

        <div>
          <label className="label" htmlFor="description">Description</label>
          <textarea id="description" rows={3} className={`input ${errors.description ? 'input-error' : ''}`} value={form.description} onChange={set('description')} placeholder="Optional details" />
          {errors.description && <p className="field-error">{errors.description}</p>}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="priority">Priority</label>
            <select id="priority" className="input" value={form.priority} onChange={set('priority')}>
              {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="category">Category</label>
            <select id="category" className="input" value={form.category} onChange={set('category')}>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className={isStudy ? '' : 'sm:col-span-3'}>
            <label className="label" htmlFor="dueDate">{isStudy ? 'Date *' : 'Due date *'}</label>
            <input id="dueDate" type="date" className={`input ${errors.dueDate ? 'input-error' : ''}`} value={form.dueDate} onChange={set('dueDate')} />
            {errors.dueDate && <p className="field-error">{errors.dueDate}</p>}
          </div>
          {isStudy && (
            <>
              <div>
                <label className="label" htmlFor="startTime">Start time</label>
                <input id="startTime" type="time" className={`input ${errors.startTime ? 'input-error' : ''}`} value={form.startTime} onChange={set('startTime')} />
                {errors.startTime && <p className="field-error">{errors.startTime}</p>}
              </div>
              <div>
                <label className="label" htmlFor="duration">Duration (min)</label>
                <input id="duration" type="number" min={5} max={720} step={5} className={`input ${errors.duration ? 'input-error' : ''}`} value={form.duration} onChange={set('duration')} placeholder="60" />
                {errors.duration && <p className="field-error">{errors.duration}</p>}
              </div>
            </>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn-secondary" onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Create'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
