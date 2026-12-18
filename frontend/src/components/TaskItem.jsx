import { BookOpen, Calendar, CheckCircle2, Circle, Clock, Pencil, Tag, Trash2 } from 'lucide-react';
import PriorityBadge from './PriorityBadge';
import { formatDate, formatDuration, isOverdue, relativeDue } from '../utils/date';

/** One task row with complete / edit / delete actions. */
export default function TaskItem({ task, onToggle, onEdit, onDelete, compact = false, busy = false }) {
  const done = task.status === 'completed';
  const overdue = isOverdue(task);

  return (
    <div
      className={`group flex items-start gap-3 rounded-xl border p-4 transition dark:border-slate-800 ${
        done ? 'border-slate-200 bg-slate-50 dark:bg-slate-900/50' : 'border-slate-200 bg-white hover:shadow-sm dark:bg-slate-900'
      } ${overdue ? 'border-l-4 border-l-red-500' : ''}`}
    >
      <button
        type="button"
        onClick={() => onToggle(task)}
        disabled={busy}
        className="mt-0.5 shrink-0 text-slate-400 transition hover:text-brand-600 disabled:opacity-50"
        aria-label={done ? 'Mark as pending' : 'Mark as completed'}
        title={done ? 'Mark as pending' : 'Mark as completed'}
      >
        {done ? <CheckCircle2 size={22} className="text-emerald-500" /> : <Circle size={22} />}
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className={`font-medium ${done ? 'text-slate-400 line-through' : ''}`}>{task.title}</h3>
          <PriorityBadge priority={task.priority} />
          {task.type === 'study' && (
            <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2 py-0.5 text-xs font-medium text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
              <BookOpen size={12} /> Study
            </span>
          )}
          {overdue && <span className="rounded-full bg-red-600 px-2 py-0.5 text-xs font-medium text-white">Overdue</span>}
        </div>

        {!compact && task.description && (
          <p className="mt-1 line-clamp-2 text-sm text-slate-500 dark:text-slate-400">{task.description}</p>
        )}

        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
          <span className={`inline-flex items-center gap-1 ${overdue ? 'font-medium text-red-600 dark:text-red-400' : ''}`}>
            <Calendar size={13} /> {formatDate(task.dueDate)} · {relativeDue(task.dueDate)}
          </span>
          {task.startTime && (
            <span className="inline-flex items-center gap-1">
              <Clock size={13} /> {task.startTime}{task.duration ? ` · ${formatDuration(task.duration)}` : ''}
            </span>
          )}
          <span className="inline-flex items-center gap-1"><Tag size={13} /> {task.category}</span>
        </div>
      </div>

      {(onEdit || onDelete) && (
        <div className="flex shrink-0 gap-1 sm:opacity-0 sm:transition sm:group-hover:opacity-100 sm:focus-within:opacity-100">
          {onEdit && (
            <button type="button" onClick={() => onEdit(task)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-brand-600 dark:hover:bg-slate-800" aria-label="Edit task" title="Edit">
              <Pencil size={16} />
            </button>
          )}
          {onDelete && (
            <button type="button" onClick={() => onDelete(task)} className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10" aria-label="Delete task" title="Delete">
              <Trash2 size={16} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
