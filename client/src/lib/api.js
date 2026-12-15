export const API_URL = (import.meta.env.VITE_API_URL || '')
  .trim()
  .replace(/\/+$/, '')
  .replace(/\/(?:api|health|ready|diagnostics)$/i, '');
export const TOKEN_KEY = 'baali-token-v1';

export function getAuthToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setAuthToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export async function apiFetch(path, options = {}) {
  const { token: explicitToken, ...fetchOptions } = options;
  const headers = { ...fetchOptions.headers };
  if (fetchOptions.body && !(fetchOptions.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  const token = explicitToken !== undefined ? explicitToken : getAuthToken();
  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, { ...fetchOptions, headers });
  } catch {
    throw new Error('Cannot reach the store server. Please try again.');
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const defaultMessage =
      response.status === 429
        ? 'Too many requests. Please wait a moment and try again.'
        : `Request failed (${response.status})`;
    const message = data.message || data.error || defaultMessage;
    const err = new Error(message);
    err.status = response.status;
    err.retryAfter = response.headers.get('Retry-After') || null;
    err.data = data;
    throw err;
  }

  return data;
}
