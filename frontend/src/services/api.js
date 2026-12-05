// frontend/src/lib/api.js
import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
});

/* ── Endpoints that must NEVER trigger the refresh interceptor ── */
const AUTH_ENDPOINTS = ['/auth/login', '/auth/register', '/auth/refresh'];

const isAuthEndpoint = (url = '') =>
  AUTH_ENDPOINTS.some((p) => url.endsWith(p));

/* ── Request: attach bearer token ── */
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

/* ── Response: refresh-token queue ── */
let isRefreshing = false;
let queue = []; // { resolve, reject }

const flushQueue = (error = null) => {
  queue.forEach(({ resolve, reject }) =>
    error ? reject(error) : resolve()
  );
  queue = [];
};

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;

    // Only handle 401, once, and not on auth endpoints
    if (
      status !== 401 ||
      !original ||
      original._retry ||
      isAuthEndpoint(original.url)
    ) {
      return Promise.reject(error);
    }

    // First request to hit a 401 while a refresh is in flight — join queue
    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        queue.push({ resolve, reject });
      }).then(() => api(original));
    }

    // Become the refresh leader
    original._retry = true;
    isRefreshing = true;

    try {
      const { data } = await api.post('/auth/refresh', null, {
        _retry: true, // extra safety: prevents interceptor recursion
      });

      if (data?.accessToken) {
        localStorage.setItem('accessToken', data.accessToken);
      }

      flushQueue();
      return api(original);
    } catch (refreshError) {
      flushQueue(refreshError);
      localStorage.removeItem('accessToken');

      const redirect = encodeURIComponent(
        window.location.pathname + window.location.search
      );
      // Avoid redirecting if we're already on /login
      if (!window.location.pathname.startsWith('/login')) {
        window.location.href = `/login?redirect=${redirect}`;
      }

      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  }
);

export default api;
