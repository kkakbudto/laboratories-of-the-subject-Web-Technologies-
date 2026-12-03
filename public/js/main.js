import {
  createProject,
  deleteProject,
  fetchProjects,
  fetchTags,
  updateProject
} from './api.js';
import { SORT_ORDERS, STORAGE_KEYS, UI_TIMINGS, VIEW_MODES } from './constants.js';
import {
  clearFormErrors,
  closeModal,
  getDomRefs,
  handleModalTabTrap,
  hideEmptyState,
  openModal,
  renderProjects,
  renderTagFilters,
  setFieldErrors,
  setLoadingState,
  setServerFormError,
  showEmptyState,
  showToast,
  updateResultsSummary,
  updateViewModeUI
} from './ui.js';
import { getTodayIsoDate, validateProjectForm } from './validation.js';

const dom = getDomRefs();

const state = {
  projects: [],
  tagStats: [],
  totalAllCount: 0,
  search: '',
  tech: '',
  sort: SORT_ORDERS.DESC,
  viewMode: loadSavedViewMode(),
  editingProjectId: null,
  deletingProject: null,
  isSubmitting: false,
  isDeleting: false
};

let searchDebounceTimer = null;
let latestLoadToken = 0;

function loadSavedViewMode() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEYS.VIEW_MODE);
    return saved === VIEW_MODES.LIST ? VIEW_MODES.LIST : VIEW_MODES.GRID;
  } catch {
    return VIEW_MODES.GRID;
  }
}

function saveViewMode(mode) {
  try {
    window.localStorage.setItem(STORAGE_KEYS.VIEW_MODE, mode);
  } catch {
  }
}

async function loadPortfolioData({ showSpinner = true } = {}) {
  const token = ++latestLoadToken;

  if (showSpinner) {
    setLoadingState(dom, true);
  }

  try {
    const hasFilters = Boolean(state.search || state.tech);
    const [projectsRes, tagsRes, allRes] = await Promise.all([
      fetchProjects({ search: state.search, tech: state.tech, sort: state.sort }),
      fetchTags(),
      hasFilters ? fetchProjects({ sort: state.sort }) : Promise.resolve(null)
    ]);

    if (token !== latestLoadToken) {
      return;
    }

    state.projects = projectsRes.projects || [];
    state.tagStats = tagsRes.tagStats || [];
    state.totalAllCount = allRes ? allRes.total : state.projects.length;

    setLoadingState(dom, false);

    renderTagFilters(dom, {
      tagStats: state.tagStats,
      activeTech: state.tech,
      totalAllProjects: state.totalAllCount,
      onSelectTag: handleTagSelect
    });

    updateResultsSummary(dom, {
      visibleCount: state.projects.length,
      totalAllCount: state.totalAllCount,
      search: state.search,
      activeTech: state.tech
    });

    if (state.projects.length === 0) {
      dom.projectsContainer.replaceChildren();
      showEmptyState(dom, {
        hasFilters,
        onAction: hasFilters ? resetAllFilters : openCreateProjectModal
      });
      return;
    }

    hideEmptyState(dom);
    renderProjects(dom, state.projects, {
      activeTech: state.tech,
      viewMode: state.viewMode,
      onTagClick: handleTagSelect,
      onEdit: openEditProjectModal,
      onDelete: openDeleteConfirmModal
    });
  } catch (error) {
    if (token !== latestLoadToken) {
      return;
    }
    setLoadingState(dom, false);
    dom.resultsSummary.textContent = 'Не удалось загрузить проекты';
    showToast(dom, error.message || 'Ошибка при загрузке данных', 'error');
  }
}

function handleTagSelect(tag) {
  state.tech = tag;
  loadPortfolioData({ showSpinner: false });
}

function resetAllFilters() {
  state.search = '';
  state.tech = '';
  dom.searchInput.value = '';
  dom.clearSearchBtn.hidden = true;
  loadPortfolioData({ showSpinner: false });
}

function setViewMode(mode) {
  state.viewMode = mode;
  saveViewMode(mode);
  updateViewModeUI(dom, mode);
}

function openCreateProjectModal() {
  state.editingProjectId = null;
  dom.projectModalTitle.textContent = 'Новый проект';
  dom.projectSubmitBtn.textContent = 'Добавить проект';
  dom.projectForm.reset();
  dom.projectDateInput.value = getTodayIsoDate();
  clearFormErrors(dom);
  openModal(dom.projectModal, dom.projectTitleInput);
}

function openEditProjectModal(project) {
  state.editingProjectId = project.id;
  dom.projectModalTitle.textContent = 'Редактировать проект';
  dom.projectSubmitBtn.textContent = 'Сохранить изменения';

  dom.projectTitleInput.value = project.title || '';
  dom.projectDescriptionInput.value = project.description || '';
  dom.projectTechInput.value = project.tech_stack || '';
  dom.projectLinkInput.value = project.link || '';
  dom.projectDateInput.value = project.date || getTodayIsoDate();

  clearFormErrors(dom);
  openModal(dom.projectModal, dom.projectTitleInput);
}

function closeProjectModal() {
  if (state.isSubmitting) {
    return;
  }
  closeModal(dom.projectModal);
}

async function handleProjectFormSubmit(event) {
  event.preventDefault();
  if (state.isSubmitting) {
    return;
  }

  const formValues = {
    title: dom.projectTitleInput.value,
    description: dom.projectDescriptionInput.value,
    tech_stack: dom.projectTechInput.value,
    link: dom.projectLinkInput.value,
    date: dom.projectDateInput.value
  };

  const validation = validateProjectForm(formValues);
  if (!validation.valid) {
    setFieldErrors(dom, validation.errors);
    return;
  }

  clearFormErrors(dom);
  state.isSubmitting = true;
  const originalBtnText = dom.projectSubmitBtn.textContent;
  dom.projectSubmitBtn.disabled = true;
  dom.projectSubmitBtn.textContent = 'Сохранение...';

  try {
    const isEditing = state.editingProjectId !== null;
    const response = isEditing
      ? await updateProject(state.editingProjectId, validation.data)
      : await createProject(validation.data);

    state.isSubmitting = false;
    closeModal(dom.projectModal);
    showToast(dom, response.message || 'Проект сохранён', 'success');
    await loadPortfolioData({ showSpinner: false });
  } catch (error) {
    if (error.details) {
      setFieldErrors(dom, error.details);
    }
    setServerFormError(dom, error.message || 'Не удалось сохранить проект');
    showToast(dom, error.message || 'Ошибка при сохранении проекта', 'error');
  } finally {
    state.isSubmitting = false;
    dom.projectSubmitBtn.disabled = false;
    dom.projectSubmitBtn.textContent = originalBtnText;
  }
}

function openDeleteConfirmModal(project) {
  state.deletingProject = project;
  dom.deleteProjectName.textContent = project.title;
  openModal(dom.deleteModal, dom.deleteCancelBtn);
}

function closeDeleteModal() {
  if (state.isDeleting) {
    return;
  }
  state.deletingProject = null;
  closeModal(dom.deleteModal);
}

async function handleConfirmDelete() {
  if (!state.deletingProject || state.isDeleting) {
    return;
  }

  const target = state.deletingProject;
  state.isDeleting = true;
  dom.deleteConfirmBtn.disabled = true;
  dom.deleteConfirmBtn.textContent = 'Удаление...';

  try {
    const response = await deleteProject(target.id);
    state.isDeleting = false;
    state.deletingProject = null;
    closeModal(dom.deleteModal);
    showToast(dom, response.message || `Проект «${target.title}» удалён`, 'success');
    await loadPortfolioData({ showSpinner: false });
  } catch (error) {
    showToast(dom, error.message || 'Не удалось удалить проект', 'error');
  } finally {
    state.isDeleting = false;
    dom.deleteConfirmBtn.disabled = false;
    dom.deleteConfirmBtn.textContent = 'Удалить';
  }
}

function bindEvents() {
  dom.addProjectBtn.addEventListener('click', openCreateProjectModal);

  dom.searchInput.addEventListener('input', () => {
    const value = dom.searchInput.value.trim();
    dom.clearSearchBtn.hidden = dom.searchInput.value.length === 0;

    window.clearTimeout(searchDebounceTimer);
    searchDebounceTimer = window.setTimeout(() => {
      if (state.search !== value) {
        state.search = value;
        loadPortfolioData({ showSpinner: false });
      }
    }, UI_TIMINGS.SEARCH_DEBOUNCE_MS);
  });

  dom.clearSearchBtn.addEventListener('click', () => {
    window.clearTimeout(searchDebounceTimer);
    dom.searchInput.value = '';
    dom.clearSearchBtn.hidden = true;
    state.search = '';
    dom.searchInput.focus();
    loadPortfolioData({ showSpinner: false });
  });

  dom.sortSelect.addEventListener('change', () => {
    state.sort = dom.sortSelect.value === SORT_ORDERS.ASC ? SORT_ORDERS.ASC : SORT_ORDERS.DESC;
    loadPortfolioData({ showSpinner: false });
  });

  dom.viewGridBtn.addEventListener('click', () => setViewMode(VIEW_MODES.GRID));
  dom.viewListBtn.addEventListener('click', () => setViewMode(VIEW_MODES.LIST));

  dom.resetFiltersBtn.addEventListener('click', resetAllFilters);

  dom.projectForm.addEventListener('submit', handleProjectFormSubmit);
  dom.projectModalCloseBtn.addEventListener('click', closeProjectModal);
  dom.projectCancelBtn.addEventListener('click', closeProjectModal);
  dom.projectModal.addEventListener('click', (event) => {
    if (event.target === dom.projectModal) {
      closeProjectModal();
    }
  });

  dom.deleteConfirmBtn.addEventListener('click', handleConfirmDelete);
  dom.deleteModalCloseBtn.addEventListener('click', closeDeleteModal);
  dom.deleteCancelBtn.addEventListener('click', closeDeleteModal);
  dom.deleteModal.addEventListener('click', (event) => {
    if (event.target === dom.deleteModal) {
      closeDeleteModal();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (!dom.projectModal.hidden) {
        closeProjectModal();
      } else if (!dom.deleteModal.hidden) {
        closeDeleteModal();
      }
      return;
    }

    if (!dom.projectModal.hidden) {
      handleModalTabTrap(event, dom.projectModal);
    } else if (!dom.deleteModal.hidden) {
      handleModalTabTrap(event, dom.deleteModal);
    }
  });
}

function init() {
  updateViewModeUI(dom, state.viewMode);
  bindEvents();
  loadPortfolioData({ showSpinner: true });
}

init();
