const express = require('express');
const {
  parseProjectId,
  validateProjectPayload,
  validateProjectsQuery
} = require('../utils/validation');

function createApiRouter(projectsRepo) {
  const router = express.Router();

  router.get('/tags', (_req, res) => {
    const result = projectsRepo.getAllTags();
    res.json(result);
  });

  router.get('/projects', (req, res) => {
    const queryResult = validateProjectsQuery(req.query);
    if (!queryResult.valid) {
      return res.status(400).json({ error: queryResult.error });
    }

    const projects = projectsRepo.findAll(queryResult.params);
    res.json({
      projects,
      total: projects.length
    });
  });

  router.get('/projects/:id', (req, res) => {
    const id = parseProjectId(req.params.id);
    if (id === null) {
      return res.status(400).json({ error: 'Некорректный идентификатор проекта' });
    }

    const project = projectsRepo.findById(id);
    if (!project) {
      return res.status(404).json({ error: 'Проект с указанным идентификатором не найден' });
    }

    res.json({ project });
  });

  router.post('/projects', (req, res) => {
    const validation = validateProjectPayload(req.body);
    if (!validation.valid) {
      return res.status(400).json({
        error: validation.error,
        details: validation.details
      });
    }

    const created = projectsRepo.create(validation.data);
    res.status(201).json({
      message: 'Проект успешно добавлен',
      project: created
    });
  });

  router.put('/projects/:id', (req, res) => {
    const id = parseProjectId(req.params.id);
    if (id === null) {
      return res.status(400).json({ error: 'Некорректный идентификатор проекта' });
    }

    const validation = validateProjectPayload(req.body);
    if (!validation.valid) {
      return res.status(400).json({
        error: validation.error,
        details: validation.details
      });
    }

    const updated = projectsRepo.update(id, validation.data);
    if (!updated) {
      return res.status(404).json({ error: 'Проект для обновления не найден' });
    }

    res.json({
      message: 'Проект успешно обновлён',
      project: updated
    });
  });

  router.delete('/projects/:id', (req, res) => {
    const id = parseProjectId(req.params.id);
    if (id === null) {
      return res.status(400).json({ error: 'Некорректный идентификатор проекта' });
    }

    const deleted = projectsRepo.remove(id);
    if (!deleted) {
      return res.status(404).json({ error: 'Проект для удаления не найден' });
    }

    res.json({
      message: 'Проект успешно удалён',
      deletedId: id
    });
  });

  return router;
}

module.exports = {
  createApiRouter
};
