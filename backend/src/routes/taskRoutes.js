import { Router } from 'express';
import {
  getTasks, getTask, createTask, updateTask, toggleTask, deleteTask, getStats,
} from '../controllers/taskController.js';
import protect from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import {
  createTaskRules, updateTaskRules, listTaskRules, idRule,
} from '../validators/taskValidators.js';

const router = Router();

// Every task route requires a logged-in user.
router.use(protect);

// /stats must come before /:id, otherwise Express would treat "stats" as an id.
router.get('/stats', getStats);

router.route('/')
  .get(listTaskRules, validate, getTasks)
  .post(createTaskRules, validate, createTask);

router.patch('/:id/toggle', idRule, validate, toggleTask);

router.route('/:id')
  .get(idRule, validate, getTask)
  .put(updateTaskRules, validate, updateTask)
  .delete(idRule, validate, deleteTask);

export default router;
