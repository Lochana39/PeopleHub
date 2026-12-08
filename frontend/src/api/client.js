import axios from 'axios';
import { tokenStore } from '../utils/tokenStore';

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080/api/v1',
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

// Turns any failure into one simple shape the pages can show.
export function toApiError(error) {
  if (error?.isApiError) return error;

  if (error?.response) {
    const data = error.response.data;
    return {
      isApiError: true,
      status: error.response.status,
      code: data?.code ?? 'UNKNOWN_ERROR',
      message: data?.message ?? 'Something went wrong. Please try again.',
      fieldErrors: Array.isArray(data?.fieldErrors) ? data.fieldErrors : [],
    };
  }

  if (error?.code === 'ECONNABORTED') {
    return {
      isApiError: true,
      status: 0,
      code: 'TIMEOUT',
      message: 'The server took too long to answer. Please try again.',
      fieldErrors: [],
    };
  }

  return {
    isApiError: true,
    status: 0,
    code: 'NETWORK_ERROR',
    message: 'Cannot reach the server. Check that the backend is running and try again.',
    fieldErrors: [],
  };
}

// { email: 'Email is required', ... } from the backend's fieldErrors list.
export function fieldErrorsToMap(apiError) {
  const map = {};
  (apiError?.fieldErrors ?? []).forEach(({ field, message }) => {
    map[field] = message;
  });
  return map;
}

let unauthorizedHandler = null;

// The auth provider registers what should happen when the server says "not signed in".
export function onUnauthorized(handler) {
  unauthorizedHandler = handler;
}

apiClient.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// A failed file download arrives as a Blob. Turn it back into the JSON error the server sent.
async function readBlobError(error) {
  const body = error?.response?.data;
  if (typeof Blob !== 'undefined' && body instanceof Blob) {
    try {
      error.response.data = JSON.parse(await body.text());
    } catch {
      error.response.data = null;
    }
  }
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    await readBlobError(error);
    const apiError = toApiError(error);
    const isLoginRequest = String(error?.config?.url ?? '').includes('/auth/login');

    if (apiError.status === 401 && !isLoginRequest && tokenStore.get() && unauthorizedHandler) {
      unauthorizedHandler(apiError);
    }
    return Promise.reject(apiError);
  },
);

export default apiClient;