import { useState } from 'react';
import toast from 'react-hot-toast';
import * as taskService from '../services/taskService';
import { getErrorMessage, getFieldErrors } from '../services/api';

/**
 * Shared create / update / toggle / delete logic used by the Dashboard, Tasks and Planner pages.
 * Each action shows a toast and then calls onChange() so the page can reload its data.
 */
export default function useTaskActions(onChange) {
  const [busyId, setBusyId] = useState(null);

  const save = async (data, existing) => {
    try {
      if (existing) await taskService.updateTask(existing._id, data);
      else await taskService.createTask(data);
      toast.success(existing ? 'Changes saved' : data.type === 'study' ? 'Study session added' : 'Task created');
      onChange?.();
    } catch (err) {
      toast.error(getErrorMessage(err));
      // Re-throw with field errors so the form can highlight the right inputs.
      const wrapped = new Error(getErrorMessage(err));
      wrapped.fieldErrors = getFieldErrors(err);
      throw wrapped;
    }
  };

  const toggle = async (task) => {
    setBusyId(task._id);
    try {
      const updated = await taskService.toggleTask(task._id);
      toast.success(updated.status === 'completed' ? 'Nice work! Task completed' : 'Marked as pending');
      onChange?.();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (task) => {
    try {
      await taskService.deleteTask(task._id);
      toast.success('Deleted');
      onChange?.();
    } catch (err) {
      toast.error(getErrorMessage(err));
      throw err;
    }
  };

  return { save, toggle, remove, busyId };
}
