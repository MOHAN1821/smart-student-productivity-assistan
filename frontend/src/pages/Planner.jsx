import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, BookOpen, CalendarClock, ChevronLeft, ChevronRight, Clock, Plus } from 'lucide-react';
import TaskItem from '../components/TaskItem';
import TaskFormModal from '../components/TaskFormModal';
import ConfirmDialog from '../components/ConfirmDialog';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import { getTasks } from '../services/taskService';
import { getErrorMessage } from '../services/api';
import useTaskActions from '../hooks/useTaskActions';
import { addDaysStr, dueStr, formatDate, formatDuration, todayStr, weekDays } from '../utils/date';

/**
 * Study Planner
 * - Weekly overview (Mon-Sun) of everything due, with study sessions and deadlines per day
 * - Selected-day schedule with study sessions ordered by start time
 * - Upcoming deadlines for the next 14 days
 */
export default function Planner() {
  const [anchor, setAnchor] = useState(todayStr());
  const [selected, setSelected] = useState(todayStr());
  const [weekItems, setWeekItems] = useState([]);
  const [deadlines, setDeadlines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const days = useMemo(() => weekDays(anchor), [anchor]);
  const today = todayStr();

  const load = useCallback(async () => {
    try {
      setError('');
      const [week, upcoming] = await Promise.all([
        getTasks({ from: days[0], to: days[6], sort: 'dueDate' }),
        getTasks({ from: today, to: addDaysStr(today, 14), status: 'pending', type: 'task', sort: 'dueDate' }),
      ]);
      setWeekItems(week);
      setDeadlines(upcoming);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [days, today]);

  useEffect(() => {
    load();
  }, [load]);

  const { save, toggle, remove, busyId } = useTaskActions(load);

  const byDay = useMemo(() => {
    const map = Object.fromEntries(days.map((d) => [d, []]));
    weekItems.forEach((t) => map[dueStr(t.dueDate)]?.push(t));
    // Study sessions with a time first (by time), then everything else
    Object.values(map).forEach((list) =>
      list.sort((a, b) => (a.startTime || '99:99').localeCompare(b.startTime || '99:99'))
    );
    return map;
  }, [weekItems, days]);

  const selectedItems = byDay[selected] || [];
  const plannedMinutes = weekItems.filter((t) => t.type === 'study').reduce((sum, t) => sum + (t.duration || 0), 0);
  const studyDone = weekItems.filter((t) => t.type === 'study' && t.status === 'completed').length;
  const studyTotal = weekItems.filter((t) => t.type === 'study').length;

  const shiftWeek = (n) => {
    const next = addDaysStr(anchor, n * 7);
    setAnchor(next);
    setSelected(weekDays(next)[0]);
  };
  const goToday = () => { setAnchor(today); setSelected(today); };

  const openCreate = () => { setEditing(null); setFormOpen(true); };
  const openEdit = (t) => { setEditing(t); setFormOpen(true); };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await remove(toDelete);
      setToDelete(null);
    } catch {
      /* toast already shown */
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <Loader label="Loading planner..." />;
  if (error) {
    return <EmptyState icon={AlertTriangle} title="Could not load planner" message={error} action={<button type="button" className="btn-primary" onClick={load}>Try again</button>} />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold">Study Planner</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Plan study sessions and keep an eye on upcoming deadlines.</p>
        </div>
        <button type="button" className="btn-primary" onClick={openCreate}><Plus size={18} /> Add study session</button>
      </div>

      {/* Weekly overview */}
      <div className="card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold">
              {formatDate(days[0], { day: 'numeric', month: 'short' })} – {formatDate(days[6], { day: 'numeric', month: 'short', year: 'numeric' })}
            </h2>
            <p className="text-xs text-slate-500">
              {studyTotal} study session{studyTotal !== 1 ? 's' : ''} · {formatDuration(plannedMinutes) || '0m'} planned · {studyDone} done
            </p>
          </div>
          <div className="flex gap-2">
            <button type="button" className="btn-secondary px-2" onClick={() => shiftWeek(-1)} aria-label="Previous week"><ChevronLeft size={18} /></button>
            <button type="button" className="btn-secondary" onClick={goToday}>This week</button>
            <button type="button" className="btn-secondary px-2" onClick={() => shiftWeek(1)} aria-label="Next week"><ChevronRight size={18} /></button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-7 gap-1 sm:gap-2">
          {days.map((d) => {
            const items = byDay[d];
            const pending = items.filter((t) => t.status === 'pending').length;
            const study = items.filter((t) => t.type === 'study').length;
            const isSelected = d === selected;
            const isToday = d === today;
            return (
              <button
                key={d}
                type="button"
                onClick={() => setSelected(d)}
                className={`flex min-h-[84px] flex-col items-center rounded-xl border p-2 text-center transition sm:min-h-[110px] ${
                  isSelected
                    ? 'border-brand-500 bg-brand-50 dark:bg-brand-500/10'
                    : 'border-slate-200 hover:border-brand-300 dark:border-slate-800'
                }`}
              >
                <span className="text-[10px] uppercase text-slate-500 sm:text-xs">{formatDate(d, { weekday: 'short' })}</span>
                <span className={`mt-1 flex h-7 w-7 items-center justify-center rounded-full text-sm font-semibold ${isToday ? 'bg-brand-600 text-white' : ''}`}>
                  {Number(d.slice(8))}
                </span>
                <div className="mt-auto flex flex-col gap-1 text-[10px] sm:text-xs">
                  {study > 0 && <span className="rounded bg-sky-100 px-1 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">{study}<span className="hidden sm:inline"> study</span></span>}
                  {pending > 0 && <span className="rounded bg-amber-100 px-1 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">{pending}<span className="hidden sm:inline"> due</span></span>}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Selected day schedule */}
        <div className="card lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-semibold">
              <Clock size={18} className="text-brand-600" />
              {selected === today ? 'Today' : formatDate(selected, { weekday: 'long', day: 'numeric', month: 'long' })}
            </h2>
            <span className="text-xs text-slate-500">{selectedItems.length} item{selectedItems.length !== 1 ? 's' : ''}</span>
          </div>
          <div className="mt-4 space-y-2">
            {selectedItems.length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title="Nothing planned"
                message="Add a study session to build your schedule for this day."
                action={<button type="button" className="btn-primary" onClick={openCreate}><Plus size={18} /> Add session</button>}
              />
            ) : (
              selectedItems.map((t) => (
                <TaskItem key={t._id} task={t} onToggle={toggle} onEdit={openEdit} onDelete={setToDelete} busy={busyId === t._id} />
              ))
            )}
          </div>
        </div>

        {/* Upcoming deadlines */}
        <div className="card">
          <h2 className="flex items-center gap-2 font-semibold">
            <CalendarClock size={18} className="text-brand-600" /> Upcoming deadlines
          </h2>
          <p className="text-xs text-slate-500">Pending tasks due in the next 14 days</p>
          <div className="mt-4 space-y-2">
            {deadlines.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">No upcoming deadlines 🎉</p>
            ) : (
              deadlines.map((t) => <TaskItem key={t._id} task={t} onToggle={toggle} busy={busyId === t._id} compact />)
            )}
          </div>
        </div>
      </div>

      <TaskFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        task={editing}
        defaults={{ type: 'study', category: 'Study', dueDate: selected, startTime: '18:00', duration: 60 }}
        onSubmit={(d) => save(d, editing)}
      />

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete item?"
        message={toDelete ? `"${toDelete.title}" will be permanently deleted. This cannot be undone.` : ''}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
        loading={deleting}
      />
    </div>
  );
}
