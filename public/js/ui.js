import { UI_TIMINGS, VIEW_MODES } from './constants.js';
import { formatDisplayDate, isSafeHttpUrl, parseTechTags } from './validation.js';

export function getDomRefs() {
  return {
    totalProjectsCount: document.getElementById('total-projects-count'),
    addProjectBtn: document.getElementById('add-project-btn'),
    searchInput: document.getElementById('search-input'),
    clearSearchBtn: document.getElementById('clear-search-btn'),
    sortSelect: document.getElementById('sort-select'),
    viewGridBtn: document.getElementById('view-grid-btn'),
    viewListBtn: document.getElementById('view-list-btn'),
    tagFilterList: document.getElementById('tag-filter-list'),
    resultsSummary: document.getElementById('results-summary'),
    resetFiltersBtn: document.getElementById('reset-filters-btn'),
    loadingState: document.getElementById('loading-state'),
    emptyState: document.getElementById('empty-state'),
    emptyStateTitle: document.getElementById('empty-state-title'),
    emptyStateDescription: document.getElementById('empty-state-description'),
    emptyStateActionBtn: document.getElementById('empty-state-action-btn'),
    projectsContainer: document.getElementById('projects-container'),

    projectModal: document.getElementById('project-modal'),
    projectModalTitle: document.getElementById('project-modal-title'),
    projectModalCloseBtn: document.getElementById('project-modal-close-btn'),
    projectForm: document.getElementById('project-form'),
    formServerError: document.getElementById('form-server-error'),
    projectTitleInput: document.getElementById('project-title-input'),
    projectDescriptionInput: document.getElementById('project-description-input'),
    projectTechInput: document.getElementById('project-tech-input'),
    projectLinkInput: document.getElementById('project-link-input'),
    projectDateInput: document.getElementById('project-date-input'),
    projectCancelBtn: document.getElementById('project-cancel-btn'),
    projectSubmitBtn: document.getElementById('project-submit-btn'),

    deleteModal: document.getElementById('delete-modal'),
    deleteModalCloseBtn: document.getElementById('delete-modal-close-btn'),
    deleteProjectName: document.getElementById('delete-project-name'),
    deleteCancelBtn: document.getElementById('delete-cancel-btn'),
    deleteConfirmBtn: document.getElementById('delete-confirm-btn'),

    toastContainer: document.getElementById('toast-container')
  };
}

const FIELD_ELEMENT_MAP = {
  title: { inputId: 'project-title-input', errorId: 'project-title-error' },
  description: { inputId: 'project-description-input', errorId: 'project-description-error' },
  tech_stack: { inputId: 'project-tech-input', errorId: 'project-tech-error' },
  link: { inputId: 'project-link-input', errorId: 'project-link-error' },
  date: { inputId: 'project-date-input', errorId: 'project-date-error' }
};

let lastFocusedElement = null;

function createEl(tag, className = '', text = '') {
  const el = document.createElement(tag);
  if (className) {
    el.className = className;
  }
  if (text) {
    el.textContent = text;
  }
  return el;
}

function tagsEqual(a, b) {
  return Boolean(a && b) && a.toLocaleLowerCase('ru-RU') === b.toLocaleLowerCase('ru-RU');
}

export function updateViewModeUI(dom, viewMode) {
  const isList = viewMode === VIEW_MODES.LIST;

  dom.projectsContainer.classList.toggle('projects-list', isList);
  dom.projectsContainer.classList.toggle('projects-grid', !isList);

  dom.viewGridBtn.setAttribute('aria-pressed', String(!isList));
  dom.viewListBtn.setAttribute('aria-pressed', String(isList));
}

export function renderTagFilters(dom, { tagStats, activeTech, totalAllProjects, onSelectTag }) {
  const fragment = document.createDocumentFragment();

  const allBtn = createEl('button', 'filter-tag-btn', 'Все');
  allBtn.type = 'button';
  allBtn.setAttribute('aria-pressed', String(!activeTech));
  if (typeof totalAllProjects === 'number') {
    const countSpan = createEl('span', 'filter-tag-count', `(${totalAllProjects})`);
    allBtn.append(' ', countSpan);
  }
  allBtn.addEventListener('click', () => onSelectTag(''));
  fragment.appendChild(allBtn);

  for (const item of tagStats) {
    const isSelected = tagsEqual(item.tag, activeTech);
    const btn = createEl('button', 'filter-tag-btn', item.tag);
    btn.type = 'button';
    btn.setAttribute('aria-pressed', String(isSelected));
    const countSpan = createEl('span', 'filter-tag-count', `(${item.count})`);
    btn.append(' ', countSpan);
    btn.addEventListener('click', () => onSelectTag(isSelected ? '' : item.tag));
    fragment.appendChild(btn);
  }

  dom.tagFilterList.replaceChildren(fragment);
}

function createProjectCard(project, { activeTech, onTagClick, onEdit, onDelete }) {
  const article = createEl('article', 'project-card');
  article.dataset.projectId = String(project.id);

  const header = createEl('div', 'project-card__header');
  const title = createEl('h3', 'project-card__title', project.title);

  const timeEl = createEl('time', 'project-card__date', formatDisplayDate(project.date));
  timeEl.dateTime = project.date;
  timeEl.title = `Дата проекта: ${project.date}`;

  header.append(title, timeEl);

  const hasDescription = Boolean(project.description && project.description.trim());
  const desc = createEl(
    'p',
    hasDescription ? 'project-card__description' : 'project-card__description project-card__description--empty',
    hasDescription ? project.description : 'Описание проекта не добавлено.'
  );

  const tagsList = createEl('ul', 'project-card__tags');
  tagsList.setAttribute('aria-label', 'Стек технологий');

  for (const tag of parseTechTags(project.tech_stack)) {
    const li = document.createElement('li');
    const tagBtn = createEl('button', 'tag-chip', tag);
    tagBtn.type = 'button';
    const isSelected = tagsEqual(tag, activeTech);
    tagBtn.setAttribute('aria-pressed', String(isSelected));
    tagBtn.setAttribute('aria-label', `Фильтровать по технологии ${tag}`);
    tagBtn.addEventListener('click', () => onTagClick(isSelected ? '' : tag));
    li.appendChild(tagBtn);
    tagsList.appendChild(li);
  }

  const footer = createEl('div', 'project-card__footer');

  if (isSafeHttpUrl(project.link)) {
    const link = createEl('a', 'project-card__link', 'Открыть проект ↗');
    link.href = project.link.trim();
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.setAttribute('aria-label', `Открыть проект «${project.title}» в новой вкладке`);
    footer.appendChild(link);
  } else {
    const noLink = createEl('span', 'project-card__no-link', 'Ссылка не указана');
    footer.appendChild(noLink);
  }

  const actions = createEl('div', 'project-card__actions');

  const editBtn = createEl('button', 'btn btn-secondary btn-sm', 'Редактировать');
  editBtn.type = 'button';
  editBtn.setAttribute('aria-label', `Редактировать проект «${project.title}»`);
  editBtn.addEventListener('click', () => onEdit(project));

  const deleteBtn = createEl('button', 'btn btn-danger-outline btn-sm', 'Удалить');
  deleteBtn.type = 'button';
  deleteBtn.setAttribute('aria-label', `Удалить проект «${project.title}»`);
  deleteBtn.addEventListener('click', () => onDelete(project));

  actions.append(editBtn, deleteBtn);
  footer.appendChild(actions);

  article.append(header, desc, tagsList, footer);
  return article;
}

export function renderProjects(dom, projects, callbacks) {
  const fragment = document.createDocumentFragment();
  for (const project of projects) {
    fragment.appendChild(createProjectCard(project, callbacks));
  }
  dom.projectsContainer.replaceChildren(fragment);
}

export function setLoadingState(dom, isLoading) {
  dom.loadingState.hidden = !isLoading;
  if (isLoading) {
    dom.emptyState.hidden = true;
    dom.projectsContainer.replaceChildren();
  }
}

export function showEmptyState(dom, { hasFilters, onAction }) {
  dom.emptyState.hidden = false;
  if (hasFilters) {
    dom.emptyStateTitle.textContent = 'Ничего не найдено';
    dom.emptyStateDescription.textContent =
      'По текущему запросу или выбранной технологии проекты не найдены. Попробуйте сбросить фильтры.';
    dom.emptyStateActionBtn.textContent = 'Сбросить фильтры';
  } else {
    dom.emptyStateTitle.textContent = 'В портфолио пока нет проектов';
    dom.emptyStateDescription.textContent =
      'Добавьте первый учебный или пет-проект, чтобы начать формировать портфолио.';
    dom.emptyStateActionBtn.textContent = '+ Добавить проект';
  }
  dom.emptyStateActionBtn.onclick = onAction;
}

export function hideEmptyState(dom) {
  dom.emptyState.hidden = true;
}

export function updateResultsSummary(dom, { visibleCount, totalAllCount, search, activeTech }) {
  dom.totalProjectsCount.textContent = String(totalAllCount);

  const hasFilters = Boolean(search || activeTech);
  dom.resetFiltersBtn.hidden = !hasFilters;

  const parts = [`Показано проектов: ${visibleCount}`];
  if (activeTech) {
    parts.push(`тег «${activeTech}»`);
  }
  if (search) {
    parts.push(`поиск «${search}»`);
  }
  dom.resultsSummary.textContent = parts.join(' · ');
}

export function clearFormErrors(dom) {
  dom.formServerError.hidden = true;
  dom.formServerError.textContent = '';

  for (const { inputId, errorId } of Object.values(FIELD_ELEMENT_MAP)) {
    const inputEl = document.getElementById(inputId);
    const errorEl = document.getElementById(errorId);
    if (inputEl) {
      inputEl.removeAttribute('aria-invalid');
    }
    if (errorEl) {
      errorEl.hidden = true;
      errorEl.textContent = '';
    }
  }
}

export function setFieldErrors(dom, errors) {
  clearFormErrors(dom);

  let firstInvalidInput = null;
  for (const [field, message] of Object.entries(errors || {})) {
    const mapping = FIELD_ELEMENT_MAP[field];
    if (!mapping) {
      continue;
    }

    const inputEl = document.getElementById(mapping.inputId);
    const errorEl = document.getElementById(mapping.errorId);
    if (inputEl) {
      inputEl.setAttribute('aria-invalid', 'true');
      if (!firstInvalidInput) {
        firstInvalidInput = inputEl;
      }
    }
    if (errorEl) {
      errorEl.textContent = message;
      errorEl.hidden = false;
    }
  }

  if (firstInvalidInput) {
    firstInvalidInput.focus();
  }
}

export function setServerFormError(dom, message) {
  dom.formServerError.textContent = message;
  dom.formServerError.hidden = false;
}

function getFocusableElements(container) {
  return Array.from(
    container.querySelectorAll(
      'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
    )
  );
}

export function openModal(modalEl, focusTargetEl) {
  if (modalEl.hidden) {
    lastFocusedElement = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  }

  modalEl.hidden = false;
  document.body.classList.add('modal-open');

  requestAnimationFrame(() => {
    if (focusTargetEl) {
      focusTargetEl.focus();
    } else {
      const [first] = getFocusableElements(modalEl);
      if (first) {
        first.focus();
      }
    }
  });
}

export function closeModal(modalEl) {
  modalEl.hidden = true;
  document.body.classList.remove('modal-open');

  if (lastFocusedElement && document.contains(lastFocusedElement)) {
    lastFocusedElement.focus();
  }
  lastFocusedElement = null;
}

export function handleModalTabTrap(event, modalEl) {
  if (event.key !== 'Tab' || modalEl.hidden) {
    return;
  }

  const focusable = getFocusableElements(modalEl);
  if (focusable.length === 0) {
    return;
  }

  const first = focusable[0];
  const last = focusable[focusable.length - 1];

  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

export function showToast(dom, message, type = 'success') {
  const toast = createEl('div', `toast toast--${type}`);
  toast.setAttribute('role', type === 'error' ? 'alert' : 'status');

  const text = createEl('span', '', message);
  const closeBtn = createEl('button', 'icon-btn toast-close', '×');
  closeBtn.type = 'button';
  closeBtn.setAttribute('aria-label', 'Закрыть уведомление');

  const removeToast = () => {
    if (toast.parentNode) {
      toast.remove();
    }
  };

  closeBtn.addEventListener('click', removeToast);
  toast.append(text, closeBtn);
  dom.toastContainer.appendChild(toast);

  window.setTimeout(removeToast, UI_TIMINGS.TOAST_DURATION_MS);
}
