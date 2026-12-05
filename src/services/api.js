import axios from 'axios';
import { API_BASE_URL } from '../config/endpoints';

// Base URL for the API.
// In development we prefer a relative '/api' so the Vite dev server can proxy requests to the backend
// (avoids browser CORS issues). In production set VITE_API_BASE to the real backend base URL.
// Create axios instance with default config
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000, // 10 seconds
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    // Add auth token if exists
    const token = localStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      // Handle specific status codes
      switch (error.response.status) {
        case 401:
          // Credential failures belong to the login/register form.
          if (/^\/auth\/(login|register|google)$/.test(error.config?.url ?? '')) break;
          if (!error.config?.headers?.Authorization) break;
          localStorage.removeItem('authToken');
          localStorage.removeItem('user');
          try { window.dispatchEvent(new Event('authChanged')); } catch (_) {}
          window.location.href = '/login';
          break;
        case 403:
          // Forbidden
          console.error('Access forbidden');
          break;
        case 404:
          // Not found
          console.error('Resource not found');
          break;
        case 500:
          // Server error
          console.error('Server error');
          break;
        default:
          console.error('An error occurred');
      }
    } else if (error.request) {
      // Network error
      console.error('Network error - please check your connection');
    }
    return Promise.reject(error);
  }
);

export default api;
