/**
 * Due dates are calendar days. The API returns them as "2026-12-20T00:00:00.000Z";
 * we only ever look at the first 10 characters ("2026-12-20") to avoid time-zone shifts.
 */

const pad = (n) => String(n).padStart(2, '0');

// Local date -> "YYYY-MM-DD"
export const toYMD = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const todayStr = () => toYMD(new Date());

export const addDaysStr = (ymd, n) => {
  const [y, m, d] = ymd.split('-').map(Number);
  return toYMD(new Date(y, m - 1, d + n));
};

// API date -> "YYYY-MM-DD"
export const dueStr = (iso) => (iso ? String(iso).slice(0, 10) : '');

export const isOverdue = (task) => task.status === 'pending' && dueStr(task.dueDate) < todayStr();
export const isDueToday = (task) => dueStr(task.dueDate) === todayStr();

// "YYYY-MM-DD" -> "Fri, 20 Dec"
export const formatDate = (ymdOrIso, opts = { weekday: 'short', day: 'numeric', month: 'short' }) => {
  const [y, m, d] = dueStr(ymdOrIso).split('-').map(Number);
  if (!y) return '';
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', opts);
};

// Human label relative to today: "Today", "Tomorrow", "2 days overdue", "in 5 days"
export const relativeDue = (iso) => {
  const due = dueStr(iso);
  const today = todayStr();
  const [y1, m1, d1] = due.split('-').map(Number);
  const [y2, m2, d2] = today.split('-').map(Number);
  const diff = Math.round((new Date(y1, m1 - 1, d1) - new Date(y2, m2 - 1, d2)) / 86400000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  if (diff < 0) return `${-diff} days ago`;
  return `in ${diff} days`;
};

// Monday-based week containing the given date: ["YYYY-MM-DD" x 7]
export const weekDays = (anchorYmd) => {
  const [y, m, d] = anchorYmd.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const mondayOffset = (date.getDay() + 6) % 7;
  const monday = new Date(y, m - 1, d - mondayOffset);
  return Array.from({ length: 7 }, (_, i) => toYMD(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i)));
};

export const formatDuration = (mins) => {
  if (!mins) return '';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return [h ? `${h}h` : '', m ? `${m}m` : ''].filter(Boolean).join(' ');
};
