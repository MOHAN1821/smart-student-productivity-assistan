import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Clock, ListTodo, Plus, TrendingUp } from 'lucide-react';
import {
  Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import StatCard from '../components/StatCard';
import TaskItem from '../components/TaskItem';
import TaskFormModal from '../components/TaskFormModal';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { getStats } from '../services/taskService';
import { getErrorMessage } from '../services/api';
import useTaskActions from '../hooks/useTaskActions';
import { CHART_COLORS } from '../utils/constants';
import { formatDate } from '../utils/date';

const greeting = () => {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
};

export default function Dashboard() {
  const { user } = useAuth();
  const { theme } = useTheme();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);

  const load = useCallback(async () => {
    try {
      setError('');
      setData(await getStats());
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const { save, toggle, busyId } = useTaskActions(load);

  if (loading) return <Loader label="Loading your dashboard..." />;
  if (error) {
    return (
      <EmptyState icon={AlertTriangle} title="Could not load dashboard" message={error} action={<button type="button" className="btn-primary" onClick={load}>Try again</button>} />
    );
  }

  const { stats, todayTasks } = data;
  const axisColor = theme === 'dark' ? '#94a3b8' : '#64748b';
  const gridColor = theme === 'dark' ? '#1e293b' : '#e2e8f0';
  const tooltipStyle = { backgroundColor: theme === 'dark' ? '#0f172a' : '#fff', border: `1px solid ${gridColor}`, borderRadius: 8 };

  const statusData = [
    { name: 'Completed', value: stats.completed, color: '#10b981' },
    { name: 'Pending', value: stats.pending - stats.overdue, color: '#6366f1' },
    { name: 'Overdue', value: stats.overdue, color: '#ef4444' },
  ].filter((d) => d.value > 0);

  const weekData = stats.last7Days.map((d) => ({ ...d, label: formatDate(d.date, { weekday: 'short' }) }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold">{greeting()}, {user?.name?.split(' ')[0]} 👋</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Here&apos;s an overview of your academic progress.</p>
        </div>
        <button type="button" className="btn-primary" onClick={() => setFormOpen(true)}>
          <Plus size={18} /> New task
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard icon={ListTodo} label="Total tasks" value={stats.total} />
        <StatCard icon={Clock} label="Pending" value={stats.pending} accent="bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400" />
        <StatCard icon={CheckCircle2} label="Completed" value={stats.completed} accent="bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400" />
        <StatCard icon={AlertTriangle} label="Overdue" value={stats.overdue} accent="bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-400" />
        <div className="card sm:col-span-2 xl:col-span-1">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500 dark:text-slate-400">Productivity</p>
            <TrendingUp size={18} className="text-brand-600" />
          </div>
          <p className="mt-1 text-2xl font-bold">{stats.productivity}%</p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div className="h-full rounded-full bg-gradient-to-r from-brand-500 to-emerald-500 transition-all" style={{ width: `${stats.productivity}%` }} />
          </div>
          <p className="mt-2 text-xs text-slate-400">{stats.completed} of {stats.total} tasks done</p>
        </div>
      </div>

      {stats.total === 0 ? (
        <EmptyState
          title="No tasks yet"
          message="Create your first task to see charts and progress here."
          action={<button type="button" className="btn-primary" onClick={() => setFormOpen(true)}><Plus size={18} /> Create a task</button>}
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="card lg:col-span-2">
            <h2 className="font-semibold">Completed in the last 7 days</h2>
            <div className="mt-4 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weekData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="label" stroke={axisColor} fontSize={12} tickLine={false} />
                  <YAxis allowDecimals={false} stroke={axisColor} fontSize={12} tickLine={false} width={30} />
                  <Tooltip contentStyle={tooltipStyle} cursor={{ fill: gridColor }} />
                  <Bar dataKey="completed" name="Completed" fill="#6366f1" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card">
            <h2 className="font-semibold">Task status</h2>
            <div className="mt-4 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie stroke={theme === "dark" ? "#0f172a" : "#fff"} data={statusData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={3}>
                    {statusData.map((d) => <Cell key={d.name} fill={d.color} />)}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: 12 }} verticalAlign="bottom" iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card">
            <h2 className="font-semibold">Tasks by priority</h2>
            <div className="mt-4 h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.byPriority} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
                  <XAxis type="number" allowDecimals={false} stroke={axisColor} fontSize={12} />
                  <YAxis type="category" dataKey="priority" stroke={axisColor} fontSize={12} width={60} />
                  <Tooltip contentStyle={tooltipStyle} cursor={{ fill: gridColor }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} iconType="circle" />
                  <Bar dataKey="total" name="Total" fill="#94a3b8" radius={[0, 4, 4, 0]} />
                  <Bar dataKey="completed" name="Completed" fill="#10b981" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card">
            <h2 className="font-semibold">Tasks by category</h2>
            <div className="mt-4 h-56">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie stroke={theme === "dark" ? "#0f172a" : "#fff"} data={stats.byCategory} dataKey="count" nameKey="category" outerRadius={75}>
                    {stats.byCategory.map((c, i) => <Cell key={c.category} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: 12 }} iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Today&apos;s tasks</h2>
              <Link to="/planner" className="text-sm font-medium text-brand-600 hover:underline">Planner</Link>
            </div>
            <div className="mt-4 space-y-2">
              {todayTasks.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">Nothing due today 🎉</p>
              ) : (
                todayTasks.map((t) => <TaskItem key={t._id} task={t} onToggle={toggle} busy={busyId === t._id} compact />)
              )}
            </div>
          </div>
        </div>
      )}

      <TaskFormModal open={formOpen} onClose={() => setFormOpen(false)} task={null} onSubmit={(d) => save(d)} />
    </div>
  );
}
