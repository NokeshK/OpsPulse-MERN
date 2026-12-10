import { createDemoApi } from './demoApi.js';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

// Demo mode: when there is no configured remote API and we are not running on
// localhost (i.e. the app is hosted on a static host such as GitHub Pages with
// no Express/MongoDB backend), fall back to a self-contained in-memory API so
// the deployed site is fully interactive with seeded data.
const hostname =
  typeof location !== 'undefined' ? location.hostname : 'localhost';
const hasRemoteApi = Boolean(import.meta.env.VITE_API_URL);
const isLocalHost = hostname === 'localhost' || hostname === '127.0.0.1';
export const isDemoMode = !hasRemoteApi && !isLocalHost;

const TOKEN_STORAGE_KEY = 'opspulse_jwt_token';

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export class ApiError extends Error {
  constructor(message, status = 500, code = 'API_ERROR', details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function request(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new ApiError(
      'Unable to reach the OpsPulse API server. Please ensure the backend is running.',
      0,
      'NETWORK_ERROR'
    );
  }

  let payload = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    payload = await response.json();
  }

  if (!response.ok || (payload && payload.success === false)) {
    const errObj = payload?.error || {};
    throw new ApiError(
      errObj.message || `Request failed with status ${response.status}`,
      response.status,
      errObj.code || 'REQUEST_FAILED',
      errObj.details || null
    );
  }

  return payload?.data ?? payload;
}

const realApi = {
  health: () => request('/health'),

  register: (body) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  login: (body) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  me: () => request('/auth/me'),

  listServices: () => request('/services'),
  createService: (body) =>
    request('/services', { method: 'POST', body: JSON.stringify(body) }),
  updateService: (id, body) =>
    request(`/services/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  deleteService: (id) =>
    request(`/services/${id}`, { method: 'DELETE' }),

  listIncidents: (params = {}) => {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        searchParams.set(key, String(value));
      }
    });
    const qs = searchParams.toString();
    return request(`/incidents${qs ? `?${qs}` : ''}`);
  },
  getIncident: (id) => request(`/incidents/${id}`),
  createIncident: (body) =>
    request('/incidents', { method: 'POST', body: JSON.stringify(body) }),
  updateIncident: (id, body) =>
    request(`/incidents/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  addTimelineEntry: (id, body) =>
    request(`/incidents/${id}/timeline`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  deleteIncident: (id) =>
    request(`/incidents/${id}`, { method: 'DELETE' }),
};

export const api = isDemoMode ? createDemoApi() : realApi;
