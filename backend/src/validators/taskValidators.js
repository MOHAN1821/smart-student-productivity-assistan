import { body, param, query } from 'express-validator';
import { PRIORITIES, STATUSES, TYPES, CATEGORIES } from '../models/Task.js';

const dateOnly = /^\d{4}-\d{2}-\d{2}/;

export const idRule = [param('id').isMongoId().withMessage('Invalid task id')];

// Shared field rules. For create, title + dueDate are required; for update everything is optional.
const fieldRules = (isUpdate) => [
  (isUpdate ? body('title').optional() : body('title'))
    .isString().trim().notEmpty().withMessage('Title is required')
    .isLength({ max: 100 }).withMessage('Title cannot exceed 100 characters'),
  body('description').optional().isString().isLength({ max: 1000 })
    .withMessage('Description cannot exceed 1000 characters'),
  body('priority').optional().isIn(PRIORITIES).withMessage(`Priority must be one of: ${PRIORITIES.join(', ')}`),
  body('category').optional().isIn(CATEGORIES).withMessage(`Category must be one of: ${CATEGORIES.join(', ')}`),
  body('status').optional().isIn(STATUSES).withMessage(`Status must be one of: ${STATUSES.join(', ')}`),
  body('type').optional().isIn(TYPES).withMessage(`Type must be one of: ${TYPES.join(', ')}`),
  (isUpdate ? body('dueDate').optional() : body('dueDate'))
    .notEmpty().withMessage('Due date is required')
    .matches(dateOnly).withMessage('Due date must be in YYYY-MM-DD format')
    .bail()
    .custom((v) => !Number.isNaN(new Date(v.slice(0, 10)).getTime())).withMessage('Due date is not a valid date'),
  body('startTime').optional({ values: 'falsy' })
    .matches(/^([01]\d|2[0-3]):[0-5]\d$/).withMessage('Start time must be HH:MM'),
  body('duration').optional({ values: 'falsy' })
    .isInt({ min: 5, max: 720 }).withMessage('Duration must be between 5 and 720 minutes').toInt(),
];

export const createTaskRules = fieldRules(false);
export const updateTaskRules = [...idRule, ...fieldRules(true)];

export const listTaskRules = [
  query('status').optional().isIn([...STATUSES, 'overdue', 'all']).withMessage('Invalid status filter'),
  query('priority').optional().isIn([...PRIORITIES, 'all']).withMessage('Invalid priority filter'),
  query('category').optional().isIn([...CATEGORIES, 'all']).withMessage('Invalid category filter'),
  query('type').optional().isIn([...TYPES, 'all']).withMessage('Invalid type filter'),
  query('sort').optional().isIn(['dueDate', '-dueDate', 'priority', '-priority', 'createdAt', '-createdAt'])
    .withMessage('Invalid sort option'),
  query('from').optional().matches(dateOnly).withMessage('from must be YYYY-MM-DD'),
  query('to').optional().matches(dateOnly).withMessage('to must be YYYY-MM-DD'),
  query('today').optional().matches(dateOnly).withMessage('today must be YYYY-MM-DD'),
  query('search').optional().isString().isLength({ max: 100 }),
];
