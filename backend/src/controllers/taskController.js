import Task, { CATEGORIES, PRIORITIES } from '../models/Task.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { addDays, resolveToday, toCalendarDate } from '../utils/dates.js';

const PRIORITY_RANK = { High: 3, Medium: 2, Low: 1 };

// Only these fields may be set by the client. Prevents mass-assignment (e.g. changing "user").
const ALLOWED_FIELDS = ['title', 'description', 'priority', 'category', 'status', 'type', 'dueDate', 'startTime', 'duration'];

const pickAllowed = (body) => {
  const data = {};
  ALLOWED_FIELDS.forEach((key) => {
    if (body[key] !== undefined) data[key] = body[key];
  });
  if (data.dueDate) data.dueDate = toCalendarDate(data.dueDate);
  if (data.startTime === '') data.startTime = undefined;
  if (data.duration === '' || data.duration === null) data.duration = undefined;
  return data;
};

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Finds a task that belongs to the logged-in user, or throws 404.
// Returning 404 (not 403) for other users' tasks avoids revealing that the id exists.
const findOwnedTask = async (id, userId) => {
  const task = await Task.findOne({ _id: id, user: userId });
  if (!task) throw new ApiError(404, 'Task not found');
  return task;
};

/**
 * GET /api/tasks
 * Query params: search, status (pending|completed|overdue), priority, category, type,
 *               from, to (YYYY-MM-DD, inclusive), sort, today (client's local date)
 */
export const getTasks = asyncHandler(async (req, res) => {
  const { search, status, priority, category, type, from, to, sort = 'dueDate', today } = req.query;
  const filter = { user: req.user._id };
  const todayDate = resolveToday(today);

  if (status === 'overdue') {
    filter.status = 'pending';
    filter.dueDate = { $lt: todayDate };
  } else if (status && status !== 'all') {
    filter.status = status;
  }
  if (priority && priority !== 'all') filter.priority = priority;
  if (category && category !== 'all') filter.category = category;
  if (type && type !== 'all') filter.type = type;

  if (from || to) {
    filter.dueDate = { ...(filter.dueDate || {}) };
    if (from) filter.dueDate.$gte = toCalendarDate(from);
    if (to) filter.dueDate.$lte = toCalendarDate(to);
  }

  if (search && search.trim()) {
    const rx = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ title: rx }, { description: rx }];
  }

  let tasks;
  if (sort === 'priority' || sort === '-priority') {
    // Priority is a string, so sort by its rank in JavaScript.
    // "priority" = High first, "-priority" = Low first. Ties are broken by due date.
    tasks = await Task.find(filter).sort({ dueDate: 1 });
    const dir = sort === 'priority' ? -1 : 1;
    tasks.sort((a, b) => dir * (PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]));
  } else {
    const field = sort.replace('-', '');
    const order = sort.startsWith('-') ? -1 : 1;
    tasks = await Task.find(filter).sort({ [field]: order, createdAt: -1 });
  }

  res.json({ success: true, count: tasks.length, tasks });
});

/**
 * GET /api/tasks/:id
 */
export const getTask = asyncHandler(async (req, res) => {
  const task = await findOwnedTask(req.params.id, req.user._id);
  res.json({ success: true, task });
});

/**
 * POST /api/tasks
 */
export const createTask = asyncHandler(async (req, res) => {
  const data = pickAllowed(req.body);
  if (data.status === 'completed') data.completedAt = new Date();

  const task = await Task.create({ ...data, user: req.user._id });
  res.status(201).json({ success: true, message: 'Task created', task });
});

/**
 * PUT /api/tasks/:id
 */
export const updateTask = asyncHandler(async (req, res) => {
  const task = await findOwnedTask(req.params.id, req.user._id);
  const data = pickAllowed(req.body);

  if (data.status && data.status !== task.status) {
    data.completedAt = data.status === 'completed' ? new Date() : null;
  }

  Object.assign(task, data);
  await task.save(); // runs schema validation
  res.json({ success: true, message: 'Task updated', task });
});

/**
 * PATCH /api/tasks/:id/toggle
 * Flips a task between pending and completed.
 */
export const toggleTask = asyncHandler(async (req, res) => {
  const task = await findOwnedTask(req.params.id, req.user._id);
  const completing = task.status === 'pending';
  task.status = completing ? 'completed' : 'pending';
  task.completedAt = completing ? new Date() : null;
  await task.save();
  res.json({ success: true, message: completing ? 'Task completed' : 'Task marked as pending', task });
});

/**
 * DELETE /api/tasks/:id
 */
export const deleteTask = asyncHandler(async (req, res) => {
  const task = await findOwnedTask(req.params.id, req.user._id);
  await task.deleteOne();
  res.json({ success: true, message: 'Task deleted', id: task._id });
});

/**
 * GET /api/tasks/stats?today=YYYY-MM-DD
 * Everything the dashboard needs, in one request.
 */
export const getStats = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const today = resolveToday(req.query.today);
  const tomorrow = addDays(today, 1);
  const weekAgo = addDays(today, -6);

  const [total, completed, overdue, todayTasks, byPriorityRaw, byCategoryRaw, completedRecent] = await Promise.all([
    Task.countDocuments({ user: userId }),
    Task.countDocuments({ user: userId, status: 'completed' }),
    Task.countDocuments({ user: userId, status: 'pending', dueDate: { $lt: today } }),
    Task.find({ user: userId, dueDate: { $gte: today, $lt: tomorrow } }).sort({ status: -1, startTime: 1 }),
    Task.aggregate([
      { $match: { user: userId } },
      { $group: { _id: '$priority', total: { $sum: 1 }, completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } } } },
    ]),
    Task.aggregate([{ $match: { user: userId } }, { $group: { _id: '$category', count: { $sum: 1 } } }]),
    Task.find({ user: userId, status: 'completed', completedAt: { $gte: weekAgo } }).select('completedAt'),
  ]);

  const pending = total - completed;
  const productivity = total === 0 ? 0 : Math.round((completed / total) * 100);

  const byPriority = PRIORITIES.map((p) => {
    const row = byPriorityRaw.find((r) => r._id === p);
    return { priority: p, total: row?.total || 0, completed: row?.completed || 0 };
  });

  const byCategory = CATEGORIES.map((c) => ({
    category: c,
    count: byCategoryRaw.find((r) => r._id === c)?.count || 0,
  })).filter((c) => c.count > 0);

  // Completed tasks per day for the last 7 days (based on completion time, UTC day)
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const day = addDays(weekAgo, i);
    const key = day.toISOString().slice(0, 10);
    const count = completedRecent.filter((t) => t.completedAt.toISOString().slice(0, 10) === key).length;
    return { date: key, completed: count };
  });

  res.json({
    success: true,
    stats: { total, pending, completed, overdue, productivity, byPriority, byCategory, last7Days },
    todayTasks,
  });
});
