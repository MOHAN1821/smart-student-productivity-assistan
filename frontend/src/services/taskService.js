import api from './api';
import { todayStr } from '../utils/date';

// Remove empty values so the query string stays clean (e.g. no "?priority=").
const clean = (params) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null && v !== 'all'));

export const getTasks = (params = {}) =>
  api.get('/tasks', { params: clean({ ...params, today: todayStr() }) }).then((r) => r.data.tasks);

export const getStats = () =>
  api.get('/tasks/stats', { params: { today: todayStr() } }).then((r) => r.data);

export const createTask = (data) => api.post('/tasks', data).then((r) => r.data.task);
export const updateTask = (id, data) => api.put(`/tasks/${id}`, data).then((r) => r.data.task);
export const toggleTask = (id) => api.patch(`/tasks/${id}/toggle`).then((r) => r.data.task);
export const deleteTask = (id) => api.delete(`/tasks/${id}`).then((r) => r.data);
