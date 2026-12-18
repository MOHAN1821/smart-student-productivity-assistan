import mongoose from 'mongoose';

export const PRIORITIES = ['Low', 'Medium', 'High'];
export const STATUSES = ['pending', 'completed'];
export const TYPES = ['task', 'study'];
export const CATEGORIES = ['Assignment', 'Exam', 'Project', 'Study', 'Personal', 'Other'];

const taskSchema = new mongoose.Schema(
  {
    // Owner of the task. Every query filters by this field so users only see their own data.
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
      default: '',
    },
    priority: { type: String, enum: PRIORITIES, default: 'Medium' },
    category: { type: String, enum: CATEGORIES, default: 'Other' },
    status: { type: String, enum: STATUSES, default: 'pending' },
    // "task" = normal to-do with a deadline, "study" = a scheduled study session (Study Planner)
    type: { type: String, enum: TYPES, default: 'task' },
    dueDate: { type: Date, required: [true, 'Due date is required'] },
    // Optional time of day for study sessions, "HH:MM" (24h)
    startTime: {
      type: String,
      match: [/^([01]\d|2[0-3]):[0-5]\d$/, 'Start time must be HH:MM'],
    },
    // Planned duration in minutes for study sessions
    duration: { type: Number, min: 5, max: 720 },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// Fast lookups for the most common queries: a user's tasks by date and by status.
taskSchema.index({ user: 1, dueDate: 1 });
taskSchema.index({ user: 1, status: 1 });

// Due dates are stored as calendar dates at 00:00 UTC (e.g. "2026-12-20" -> 2026-12-20T00:00:00Z).
// "Overdue" is not stored: it is calculated from status + dueDate (see taskController.getStats
// and the frontend's utils/date.js), so it can never get out of sync.

taskSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

const Task = mongoose.model('Task', taskSchema);
export default Task;
