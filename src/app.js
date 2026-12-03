const path = require('node:path');
const express = require('express');
const { createProjectsRepository } = require('./db/database');
const { createApiRouter } = require('./routes/projects');

const PUBLIC_DIR = path.resolve(__dirname, '../public');

function createApp(db) {
  const app = express();
  const projectsRepo = createProjectsRepository(db);

  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));
  app.use(express.static(PUBLIC_DIR));
  app.use('/api', createApiRouter(projectsRepo));

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Запрошенный API-маршрут не найден' });
  });

  app.use((err, _req, res, _next) => {
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
      return res.status(400).json({ error: 'Некорректный формат JSON в теле запроса' });
    }

    console.error('Ошибка сервера:', err);
    res.status(500).json({ error: 'Внутренняя ошибка сервера. Попробуйте позже.' });
  });

  return app;
}

module.exports = {
  createApp
};
