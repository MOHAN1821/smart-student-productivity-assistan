// Must match the enums in backend/src/models/Task.js
export const PRIORITIES = ['Low', 'Medium', 'High'];
export const CATEGORIES = ['Assignment', 'Exam', 'Project', 'Study', 'Personal', 'Other'];

export const PRIORITY_STYLES = {
  High: 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300',
  Medium: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  Low: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
};

export const CHART_COLORS = ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];
