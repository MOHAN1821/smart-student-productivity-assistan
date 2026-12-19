import axios from 'axios';

export const TOKEN_KEY = 'ssp_token';

/**
 * One Axios instance for the whole app.
 * - baseURL is /api by default (override with VITE_API_URL in frontend/.env)
 * - the request interceptor attaches the JWT to every call
 * - the response interceptor reports 401s so the app can log the user out
 */
const api = axios.create({
  // Same server serves the app and the API, so a relative path works everywhere.
  // In development Vite proxies /api to the backend (see vite.config.js).
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 70000, // Render free tier can take ~50s to wake up
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => {
  onUnauthorized = fn;
};

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isAuthCall = error.config?.url?.startsWith('/auth/login') || error.config?.url?.startsWith('/auth/register');
    if (error.response?.status === 401 && !isAuthCall) onUnauthorized();
    return Promise.reject(error);
  }
);

/** Turns any Axios error into a readable message for toasts and forms. */
export const getErrorMessage = (error) => {
  if (error.response?.data?.message) return error.response.data.message;
  if (error.code === 'ECONNABORTED') return 'The server took too long to respond.';
  if (error.request && !error.response) return 'Cannot reach the server. If it was idle, wait a minute and try again.';
  return error.message || 'Something went wrong';
};

/** Field errors from the backend validator: { field: message } */
export const getFieldErrors = (error) => {
  const list = error.response?.data?.errors;
  if (!Array.isArray(list)) return {};
  return list.reduce((acc, e) => ({ ...acc, [e.field]: e.message }), {});
};

export default api;
