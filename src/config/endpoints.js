const trimTrailingSlash = (value = '') => String(value).trim().replace(/\/+$/, '');

// VITE_API_BASE is the complete REST root, e.g. https://api.example.com/api.
// In local development, relative paths go through the Vite proxy.
export const API_BASE_URL = trimTrailingSlash(import.meta.env.VITE_API_BASE) || '/api';

const configuredWsBase = trimTrailingSlash(import.meta.env.VITE_WS_BASE);
const inferredBackendBase = API_BASE_URL.startsWith('http')
  ? API_BASE_URL.replace(/\/api$/, '')
  : '';

// SockJS accepts a relative URL, allowing /ws to use the same development proxy.
export const WS_BASE_URL = configuredWsBase || inferredBackendBase;

export const apiEndpoint = (path = '') => `${API_BASE_URL}/${String(path).replace(/^\/+/, '')}`;
export const wsEndpoint = (path = '') => `${WS_BASE_URL}/${String(path).replace(/^\/+/, '')}`;
