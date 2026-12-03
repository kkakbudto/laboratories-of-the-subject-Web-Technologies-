import { API_ENDPOINTS } from './constants.js';

export class ApiError extends Error {
  constructor(message, status, details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

async function requestJson(url, options = {}) {
  const headers = {
    Accept: 'application/json',
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(options.headers || {})
  };

  let response;
  try {
    response = await fetch(url, { ...options, headers });
  } catch {
    throw new ApiError('Не удалось подключиться к серверу. Проверьте соединение.', 0);
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message =
      (data && typeof data.error === 'string' && data.error) ||
      `Ошибка сервера (HTTP ${response.status})`;
    const details = data && data.details && typeof data.details === 'object' ? data.details : null;
    throw new ApiError(message, response.status, details);
  }

  return data;
}

export async function fetchProjects({ search = '', tech = '', sort = 'desc' } = {}) {
  const query = new URLSearchParams();
  if (search) {
    query.set('search', search);
  }
  if (tech) {
    query.set('tech', tech);
  }
  if (sort) {
    query.set('sort', sort);
  }

  const queryString = query.toString();
  const url = queryString ? `${API_ENDPOINTS.PROJECTS}?${queryString}` : API_ENDPOINTS.PROJECTS;
  return requestJson(url);
}

export async function fetchTags() {
  return requestJson(API_ENDPOINTS.TAGS);
}

export async function createProject(payload) {
  return requestJson(API_ENDPOINTS.PROJECTS, {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export async function updateProject(id, payload) {
  return requestJson(`${API_ENDPOINTS.PROJECTS}/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(payload)
  });
}

export async function deleteProject(id) {
  return requestJson(`${API_ENDPOINTS.PROJECTS}/${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
}
