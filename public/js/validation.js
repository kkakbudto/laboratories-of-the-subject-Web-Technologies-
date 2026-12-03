import { FIELD_LIMITS } from './constants.js';

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const dateFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'short',
  year: 'numeric'
});

export function parseTechTags(rawTechStack) {
  if (typeof rawTechStack !== 'string') {
    return [];
  }

  const seen = new Set();
  const tags = [];

  for (const part of rawTechStack.split(',')) {
    const trimmed = part.trim();
    if (!trimmed) {
      continue;
    }

    const key = trimmed.toLocaleLowerCase('ru-RU');
    if (!seen.has(key)) {
      seen.add(key);
      tags.push(trimmed);
    }
  }

  return tags;
}

export function isSafeHttpUrl(urlStr) {
  if (typeof urlStr !== 'string' || !urlStr.trim()) {
    return false;
  }

  try {
    const parsed = new URL(urlStr.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isValidIsoDate(dateStr) {
  if (typeof dateStr !== 'string' || !ISO_DATE_REGEX.test(dateStr)) {
    return false;
  }

  const [year, month, day] = dateStr.split('-').map(Number);
  const utcDate = new Date(Date.UTC(year, month - 1, day));

  return (
    utcDate.getUTCFullYear() === year &&
    utcDate.getUTCMonth() === month - 1 &&
    utcDate.getUTCDate() === day
  );
}

export function formatDisplayDate(isoDate) {
  if (!isValidIsoDate(isoDate)) {
    return isoDate || '';
  }

  const [year, month, day] = isoDate.split('-').map(Number);
  return dateFormatter.format(new Date(Date.UTC(year, month - 1, day)));
}

export function getTodayIsoDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function validateProjectForm(values) {
  const errors = {};

  const title = (values.title || '').trim();
  const description = (values.description || '').trim();
  const tags = parseTechTags(values.tech_stack || '');
  const link = (values.link || '').trim();
  const date = (values.date || '').trim();

  if (!title) {
    errors.title = 'Укажите название проекта';
  } else if (title.length > FIELD_LIMITS.TITLE_MAX) {
    errors.title = `Название не должно превышать ${FIELD_LIMITS.TITLE_MAX} символов`;
  }

  if (description.length > FIELD_LIMITS.DESCRIPTION_MAX) {
    errors.description = `Описание не должно превышать ${FIELD_LIMITS.DESCRIPTION_MAX} символов`;
  }

  if (tags.length === 0) {
    errors.tech_stack = 'Укажите хотя бы одну технологию через запятую';
  } else if (tags.length > FIELD_LIMITS.MAX_TAGS) {
    errors.tech_stack = `Можно указать не более ${FIELD_LIMITS.MAX_TAGS} технологий`;
  } else if (tags.some((tag) => tag.length > FIELD_LIMITS.TAG_MAX)) {
    errors.tech_stack = `Каждый тег должен быть не длиннее ${FIELD_LIMITS.TAG_MAX} символов`;
  }

  if (link) {
    if (link.length > FIELD_LIMITS.LINK_MAX) {
      errors.link = `Ссылка не должна превышать ${FIELD_LIMITS.LINK_MAX} символов`;
    } else if (!isSafeHttpUrl(link)) {
      errors.link = 'Укажите корректную ссылку, начинающуюся с http:// или https://';
    }
  }

  if (!date) {
    errors.date = 'Выберите дату проекта';
  } else if (!isValidIsoDate(date)) {
    errors.date = 'Укажите корректную дату в формате ГГГГ-ММ-ДД';
  }

  return {
    valid: Object.keys(errors).length === 0,
    data: {
      title,
      description,
      tech_stack: tags.join(', '),
      link,
      date
    },
    errors
  };
}
