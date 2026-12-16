const TOKEN_KEY = 'cm_token';

export const UNAUTHORIZED_EVENT = 'cm:unauthorized';

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Storage can be unavailable in private modes; the app still works for the session.
  }
}

/**
 * Small fetch wrapper for the CampusMarket API.
 * Throws ApiError with a human friendly message and the HTTP status.
 */
export async function api(
  path,
  { method = 'GET', body, formData, signal, auth = true } = {}
) {
  const headers = {};
  const token = getToken();
  const sentAuth = auth && !!token;

  if (sentAuth) headers.Authorization = `Bearer ${token}`;

  let payload;
  if (formData) {
    payload = formData;
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers,
      body: payload,
      signal
    });
  } catch (err) {
    if (err?.name === 'AbortError') throw err;

    throw new ApiError(
      'Network error. Please check your connection and try again.',
      0
    );
  }

  const text = await res.text();
  let data = null;

  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!res.ok) {
    if (res.status === 401 && sentAuth) {
      window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT));
    }

    throw new ApiError(
      data?.error || `Something went wrong (${res.status})`,
      res.status
    );
  }

  return data;
}

export function buildQuery(params = {}) {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '' || value === false) {
      return;
    }
    query.set(key, String(value));
  });

  const text = query.toString();
  return text ? `?${text}` : '';
}

/** Fetch every page of a listing query (used for "my listings" and favorites). */
export async function fetchAllListings(params = {}, signal) {
  const first = await api(
    '/listings' + buildQuery({ ...params, page: 1 }),
    { signal }
  );

  const items = [...first.items];

  for (let page = 2; page <= first.pages; page += 1) {
    const next = await api(
      '/listings' + buildQuery({ ...params, page }),
      { signal }
    );
    items.push(...next.items);
  }

  return items;
}

export function uploadUrl(image) {
  return `/uploads/${encodeURIComponent(image)}`;
}
