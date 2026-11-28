
// The ONLY place in the React app that calls fetch().
// Every service (menu, orders, auth, stats) goes through apiRequest().

import { tokenStorage } from '../utils/storage.js';

// Backend API address
export const API_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
).replace(/\/$/, '');

// An error with the HTTP status and any field errors attached.
export class ApiRequestError extends Error {
  constructor(message, status = 0, errors = []) {
    super(message);
    this.status = status;
    this.errors = errors;
  }

  fieldErrors() {
    return Object.fromEntries(
      this.errors.map((error) => [error.field, error.message])
    );
  }
}

export async function apiRequest(
  path,
  { method = 'GET', body, auth = false, signal } = {}
) {
  const headers = { Accept: 'application/json' };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (auth) {
    const token = tokenStorage.get();

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  let response;

  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal
    });
  } catch (error) {
    if (error.name === 'AbortError') {
      throw error;
    }

    throw new ApiRequestError(
      'Unable to reach the server. Please check your internet connection and try again.'
    );
  }

  let json = null;

  try {
    json = await response.json();
  } catch {
    // The server returned a response that is not JSON.
  }

  if (!response.ok || !json?.success) {
    if (auth && response.status === 401) {
      window.dispatchEvent(new Event('auth:expired'));
    }

    const fallback = response.status >= 500
      ? 'The server is having a problem. Please try again shortly.'
      : 'Request failed. Please try again.';

    throw new ApiRequestError(
      json?.message || fallback,
      response.status,
      json?.errors || []
    );
  }

  return json;
}
