const { initDatabase } = require('./src/db/database');
const { createApp } = require('./src/app');

const PORT = Number(process.env.PORT) || 3000;

const db = initDatabase();
const app = createApp(db);

const server = app.listen(PORT, () => {
  console.log(`Сервер портфолио запущен: http://localhost:${PORT}`);
});

function shutdown() {
  server.close(() => {
    db.close();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
