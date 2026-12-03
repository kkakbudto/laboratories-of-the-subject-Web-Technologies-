const LIMITS = Object.freeze({
  TITLE_MAX: 120,
  DESCRIPTION_MAX: 2000,
  TAG_MAX: 40,
  MAX_TAGS: 20,
  LINK_MAX: 500
});

const VALID_SORT_ORDERS = new Set(['asc', 'desc']);
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const POSITIVE_INT_REGEX = /^[1-9]\d*$/;

function normalizeTechStack(rawTechStack) {
  if (typeof rawTechStack !== 'string') {
    return { normalized: '', tags: [] };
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

  return {
    normalized: tags.join(', '),
    tags
  };
}

function isValidIsoDate(dateStr) {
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

function isValidHttpUrl(urlStr) {
  if (typeof urlStr !== 'string') {
    return false;
  }

  try {
    const parsed = new URL(urlStr);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function validateProjectPayload(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return {
      valid: false,
      error: 'Тело запроса должно быть JSON-объектом с данными проекта'
    };
  }

  const details = {};

  const rawTitle = typeof body.title === 'string' ? body.title.trim() : '';
  if (!rawTitle) {
    details.title = 'Укажите название проекта';
  } else if (rawTitle.length > LIMITS.TITLE_MAX) {
    details.title = `Название проекта не должно превышать ${LIMITS.TITLE_MAX} символов`;
  }

  let description = '';
  if (body.description !== undefined && body.description !== null) {
    if (typeof body.description !== 'string') {
      details.description = 'Описание проекта должно быть строкой';
    } else {
      description = body.description.trim();
      if (description.length > LIMITS.DESCRIPTION_MAX) {
        details.description = `Описание не должно превышать ${LIMITS.DESCRIPTION_MAX} символов`;
      }
    }
  }

  let normalizedTechStack = '';
  if (typeof body.tech_stack !== 'string') {
    details.tech_stack = 'Укажите стек технологий через запятую';
  } else {
    const { normalized, tags } = normalizeTechStack(body.tech_stack);
    if (tags.length === 0) {
      details.tech_stack = 'Укажите хотя бы одну технологию в стеке';
    } else if (tags.length > LIMITS.MAX_TAGS) {
      details.tech_stack = `Можно указать не более ${LIMITS.MAX_TAGS} технологий`;
    } else if (tags.some((tag) => tag.length > LIMITS.TAG_MAX)) {
      details.tech_stack = `Длина одного тега не должна превышать ${LIMITS.TAG_MAX} символов`;
    } else {
      normalizedTechStack = normalized;
    }
  }

  let link = '';
  if (body.link !== undefined && body.link !== null) {
    if (typeof body.link !== 'string') {
      details.link = 'Ссылка должна быть строкой';
    } else {
      link = body.link.trim();
      if (link.length > LIMITS.LINK_MAX) {
        details.link = `Ссылка не должна превышать ${LIMITS.LINK_MAX} символов`;
      } else if (link && !isValidHttpUrl(link)) {
        details.link = 'Ссылка должна начинаться с http:// или https:// и иметь корректный URL';
      }
    }
  }

  const rawDate = typeof body.date === 'string' ? body.date.trim() : '';
  if (!rawDate) {
    details.date = 'Укажите дату проекта в формате ГГГГ-ММ-ДД';
  } else if (!isValidIsoDate(rawDate)) {
    details.date = 'Некорректная дата. Используйте существующую дату в формате YYYY-MM-DD';
  }

  if (Object.keys(details).length > 0) {
    return {
      valid: false,
      error: 'Ошибка валидации данных проекта',
      details
    };
  }

  return {
    valid: true,
    data: {
      title: rawTitle,
      description,
      tech_stack: normalizedTechStack,
      link,
      date: rawDate
    }
  };
}

function parseProjectId(rawId) {
  if (typeof rawId !== 'string' || !POSITIVE_INT_REGEX.test(rawId)) {
    return null;
  }

  const parsed = Number(rawId);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

function escapeLikePattern(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

function validateProjectsQuery(query) {
  const search = typeof query.search === 'string' ? query.search.trim() : '';
  const tech = typeof query.tech === 'string' ? query.tech.trim() : '';

  let sort = 'desc';
  if (query.sort !== undefined && query.sort !== '') {
    if (typeof query.sort !== 'string' || !VALID_SORT_ORDERS.has(query.sort.toLowerCase())) {
      return {
        valid: false,
        error: 'Некорректный параметр сортировки sort. Допустимые значения: desc, asc'
      };
    }
    sort = query.sort.toLowerCase();
  }

  return {
    valid: true,
    params: { search, tech, sort }
  };
}

module.exports = {
  LIMITS,
  normalizeTechStack,
  isValidIsoDate,
  isValidHttpUrl,
  validateProjectPayload,
  parseProjectId,
  escapeLikePattern,
  validateProjectsQuery
};
