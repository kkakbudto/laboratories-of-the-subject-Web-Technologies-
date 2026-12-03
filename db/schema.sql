CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT DEFAULT '',
    tech_stack TEXT NOT NULL,
    link TEXT DEFAULT '',
    date TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_projects_date ON projects (date);
