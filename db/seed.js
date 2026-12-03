const SEED_PROJECTS = [
  {
    title: 'Микросервис рассылки уведомлений (Docker)',
    description:
      'Горизонтально масштабируемая система асинхронной рассылки уведомлений в микросервисной архитектуре: управляющий сервис (manager), брокер сообщений и worker-узлы на Python.',
    tech_stack: 'Python, Docker, Docker Compose, UNIX',
    link: 'https://github.com/kkakbudto/OC_UNIX_LABS/tree/lab4/932402/Chumackova',
    date: '2026-12-03'
  },
  {
    title: 'Список покупок: REST API и веб-интерфейс',
    description:
      'Серверное приложение на Node.js и Express с базой данных SQLite для управления списком покупок: фильтрация по приоритетам (LOW, MEDIUM, HIGH), переключение статуса и CRUD.',
    tech_stack: 'Node.js, Express, SQLite, HTML5, JavaScript',
    link: 'https://github.com/kkakbudto/laboratories-of-the-subject-Web-Technologies-/tree/932402.chumackova.daria.lab7',
    date: '2026-11-27'
  },
  {
    title: 'Дедупликатор файлов через жёсткие ссылки (hardlink_dedup)',
    description:
      'Консольное приложение на C++17 для поиска файлов с одинаковым содержимым по хэшу SHA-1 в указанном каталоге и замены дубликатов на жёсткие ссылки без вызова внешних утилит.',
    tech_stack: 'C++17, UNIX, Makefile',
    link: 'https://github.com/kkakbudto/OC_UNIX_LABS/tree/lab3/932402/Chumackova',
    date: '2026-11-27'
  },
  {
    title: 'Генератор UUID + PWA (офлайн-приложение)',
    description:
      'Веб-сервер на Node.js и Express с API пакетной генерации UUID, раздачей статики и поддержкой Progressive Web App (манифест с иконками и Service Worker для работы офлайн).',
    tech_stack: 'Node.js, Express, PWA, HTML5, CSS3, JavaScript',
    link: 'https://github.com/kkakbudto/laboratories-of-the-subject-Web-Technologies-/tree/932402.chumackova.daria.lab6',
    date: '2026-11-26'
  },
  {
    title: 'Персональная веб-страница «О себе» и словарь',
    description:
      'Адаптивный сайт на Flexbox и CSS Grid с переключением темы и языка, аудио-озвучкой фраз, таблицей интерактивного словаря, статистикой слов и сохранением в localStorage.',
    tech_stack: 'HTML5, CSS3, JavaScript, localStorage',
    link: 'https://github.com/kkakbudto/kkakbudto.github.io',
    date: '2026-11-07'
  },
  {
    title: 'Экспертная система «Оценка баланса состава тела человека»',
    description:
      'Разработка и программная реализация экспертной системы нечёткого логического вывода на Python для оценки сбалансированности состава тела на основе физиологических показателей.',
    tech_stack: 'Python',
    link: 'https://github.com/kkakbudto/tsu-body-balance-expert-system',
    date: '2026-03-12'
  }
];

function seedIfEmpty(db) {
  const { count } = db.prepare('SELECT COUNT(*) AS count FROM projects').get();
  if (count > 0) {
    return 0;
  }

  const insertStmt = db.prepare(`
    INSERT INTO projects (title, description, tech_stack, link, date)
    VALUES (@title, @description, @tech_stack, @link, @date)
  `);

  const insertMany = db.transaction((projects) => {
    for (const project of projects) {
      insertStmt.run(project);
    }
    return projects.length;
  });

  return insertMany(SEED_PROJECTS);
}

module.exports = {
  SEED_PROJECTS,
  seedIfEmpty
};
