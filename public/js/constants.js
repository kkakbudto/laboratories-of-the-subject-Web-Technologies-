export const API_ENDPOINTS = Object.freeze({
  PROJECTS: '/api/projects',
  TAGS: '/api/tags'
});

export const VIEW_MODES = Object.freeze({
  GRID: 'grid',
  LIST: 'list'
});

export const SORT_ORDERS = Object.freeze({
  DESC: 'desc',
  ASC: 'asc'
});

export const STORAGE_KEYS = Object.freeze({
  VIEW_MODE: 'portfolio_view_mode'
});

export const UI_TIMINGS = Object.freeze({
  SEARCH_DEBOUNCE_MS: 280,
  TOAST_DURATION_MS: 4000
});

export const FIELD_LIMITS = Object.freeze({
  TITLE_MAX: 120,
  DESCRIPTION_MAX: 2000,
  TAG_MAX: 40,
  MAX_TAGS: 20,
  LINK_MAX: 500
});
