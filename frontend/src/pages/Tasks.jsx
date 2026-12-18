import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Plus, Search, SearchX } from 'lucide-react';
import TaskItem from '../components/TaskItem';
import TaskFormModal from '../components/TaskFormModal';
import ConfirmDialog from '../components/ConfirmDialog';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import { getTasks } from '../services/taskService';
import { getErrorMessage } from '../services/api';
import useTaskActions from '../hooks/useTaskActions';
import { CATEGORIES, PRIORITIES } from '../utils/constants';

const initialFilters = { search: '', status: 'all', priority: 'all', category: 'all', sort: 'dueDate' };

export default function Tasks() {
  const [tasks, setTasks] = useState([]);
  const [filters, setFilters] = useState(initialFilters);
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Wait 300ms after the user stops typing before searching, to avoid a request per keystroke.
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(filters.search), 300);
    return () => clearTimeout(t);
  }, [filters.search]);

  const load = useCallback(async () => {
    try {
      setError('');
      const { search, ...rest } = filters;
      setTasks(await getTasks({ ...rest, search: debouncedSearch }));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.status, filters.priority, filters.category, filters.sort, debouncedSearch]);

  useEffect(() => {
    load();
  }, [load]);

  const { save, toggle, remove, busyId } = useTaskActions(load);

  const setFilter = (key) => (e) => setFilters((f) => ({ ...f, [key]: e.target.value }));
  const hasFilters = JSON.stringify(filters) !== JSON.stringify(initialFilters);

  const openCreate = () => { setEditing(null); setFormOpen(true); };
  const openEdit = (task) => { setEditing(task); setFormOpen(true); };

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

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold">Tasks</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Create, organise and track all your academic work.</p>
        </div>
        <button type="button" className="btn-primary" onClick={openCreate}><Plus size={18} /> New task</button>
      </div>

      <div className="card grid gap-3 md:grid-cols-2 xl:grid-cols-6">
        <div className="relative md:col-span-2">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="input pl-9" placeholder="Search title or description..." value={filters.search} onChange={setFilter('search')} aria-label="Search tasks" />
        </div>
        <select className="input" value={filters.status} onChange={setFilter('status')} aria-label="Filter by status">
          <option value="all">All statuses</option>
          <option value="pending">Pending</option>
          <option value="completed">Completed</option>
          <option value="overdue">Overdue</option>
        </select>
        <select className="input" value={filters.priority} onChange={setFilter('priority')} aria-label="Filter by priority">
          <option value="all">All priorities</option>
          {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <select className="input" value={filters.category} onChange={setFilter('category')} aria-label="Filter by category">
          <option value="all">All categories</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select className="input" value={filters.sort} onChange={setFilter('sort')} aria-label="Sort tasks">
          <option value="dueDate">Due date (soonest)</option>
          <option value="-dueDate">Due date (latest)</option>
          <option value="priority">Priority (high → low)</option>
          <option value="-priority">Priority (low → high)</option>
          <option value="-createdAt">Recently added</option>
        </select>
      </div>

      {loading ? (
        <Loader label="Loading tasks..." />
      ) : error ? (
        <EmptyState icon={AlertTriangle} title="Could not load tasks" message={error} action={<button type="button" className="btn-primary" onClick={load}>Try again</button>} />
      ) : tasks.length === 0 ? (
        hasFilters ? (
          <EmptyState icon={SearchX} title="No matching tasks" message="Try a different search or clear the filters." action={<button type="button" className="btn-secondary" onClick={() => setFilters(initialFilters)}>Clear filters</button>} />
        ) : (
          <EmptyState title="No tasks yet" message="Add your assignments, exams and projects to get started." action={<button type="button" className="btn-primary" onClick={openCreate}><Plus size={18} /> Create your first task</button>} />
        )
      ) : (
        <div className="space-y-2">
          <p className="text-sm text-slate-500">{tasks.length} task{tasks.length !== 1 ? 's' : ''}</p>
          {tasks.map((t) => (
            <TaskItem key={t._id} task={t} onToggle={toggle} onEdit={openEdit} onDelete={setToDelete} busy={busyId === t._id} />
          ))}
        </div>
      )}

      <TaskFormModal open={formOpen} onClose={() => setFormOpen(false)} task={editing} onSubmit={(d) => save(d, editing)} />

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete task?"
        message={toDelete ? `"${toDelete.title}" will be permanently deleted. This cannot be undone.` : ''}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
        loading={deleting}
      />
    </div>
  );
}
