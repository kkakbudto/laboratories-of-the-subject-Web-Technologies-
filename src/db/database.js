const fs = require('node:fs');
const path = require('node:path');
const Database = require('better-sqlite3');
const { seedIfEmpty } = require('../../db/seed');
const { escapeLikePattern, normalizeTechStack } = require('../utils/validation');

const DEFAULT_DB_PATH = path.resolve(__dirname, '../../db/portfolio.sqlite');
const SCHEMA_PATH = path.resolve(__dirname, '../../db/schema.sql');

function initDatabase(options = {}) {
  const dbPath = options.dbPath || DEFAULT_DB_PATH;
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new Database(dbPath);
  if (dbPath !== ':memory:') {
    db.pragma('journal_mode = WAL');
  }

  db.function('unicode_lower', (value) => {
    if (value === null || value === undefined) {
      return '';
    }
    return String(value).toLocaleLowerCase('ru-RU');
  });

  const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');
  db.exec(schemaSql);

  if (!options.skipSeed) {
    seedIfEmpty(db);
  }

  return db;
}

function createProjectsRepository(db) {
  function findAll({ search = '', tech = '', sort = 'desc' } = {}) {
    const conditions = [];
    const params = [];

    if (search) {
      conditions.push("unicode_lower(title) LIKE '%' || unicode_lower(?) || '%' ESCAPE '\\'");
      params.push(escapeLikePattern(search));
    }

    if (tech) {
      conditions.push(
        "(',' || REPLACE(unicode_lower(tech_stack), ', ', ',') || ',') LIKE ('%,' || unicode_lower(?) || ',%') ESCAPE '\\'"
      );
      params.push(escapeLikePattern(tech));
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const direction = sort === 'asc' ? 'ASC' : 'DESC';

    const sql = `
      SELECT id, title, description, tech_stack, link, date
      FROM projects
      ${whereClause}
      ORDER BY date ${direction}, id ${direction}
    `;

    return db.prepare(sql).all(...params);
  }

  function findById(id) {
    return db
      .prepare('SELECT id, title, description, tech_stack, link, date FROM projects WHERE id = ?')
      .get(id);
  }

  function create({ title, description, tech_stack, link, date }) {
    const info = db
      .prepare(
        `
        INSERT INTO projects (title, description, tech_stack, link, date)
        VALUES (@title, @description, @tech_stack, @link, @date)
      `
      )
      .run({ title, description, tech_stack, link, date });

    return findById(Number(info.lastInsertRowid));
  }

  function update(id, { title, description, tech_stack, link, date }) {
    const info = db
      .prepare(
        `
        UPDATE projects
        SET title = @title,
            description = @description,
            tech_stack = @tech_stack,
            link = @link,
            date = @date
        WHERE id = @id
      `
      )
      .run({ id, title, description, tech_stack, link, date });

    if (info.changes === 0) {
      return null;
    }

    return findById(id);
  }

  function remove(id) {
    const info = db.prepare('DELETE FROM projects WHERE id = ?').run(id);
    return info.changes > 0;
  }

  function getAllTags() {
    const rows = db.prepare('SELECT tech_stack FROM projects').all();
    const tagMap = new Map();

    for (const row of rows) {
      const { tags } = normalizeTechStack(row.tech_stack);
      for (const tag of tags) {
        const key = tag.toLocaleLowerCase('ru-RU');
        const existing = tagMap.get(key);
        if (existing) {
          existing.count += 1;
        } else {
          tagMap.set(key, { tag, count: 1 });
        }
      }
    }

    const tagStats = Array.from(tagMap.values()).sort((a, b) =>
      a.tag.localeCompare(b.tag, 'ru', { sensitivity: 'base' })
    );

    return {
      tags: tagStats.map((item) => item.tag),
      tagStats
    };
  }

  return {
    findAll,
    findById,
    create,
    update,
    remove,
    getAllTags
  };
}

module.exports = {
  DEFAULT_DB_PATH,
  initDatabase,
  createProjectsRepository
};
