// Camada de banco de dados — SQLite nativo do Node (módulo node:sqlite).
// O arquivo do banco fica em ./data/blog.db e é criado automaticamente.
const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const DATA_DIR = path.join(__dirname, 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new DatabaseSync(path.join(DATA_DIR, 'blog.db'));

db.exec(`
  CREATE TABLE IF NOT EXISTS posts (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    slug         TEXT    NOT NULL UNIQUE,
    title        TEXT    NOT NULL,
    summary      TEXT    NOT NULL,
    content      TEXT    NOT NULL,
    category     TEXT    NOT NULL,
    author       TEXT    NOT NULL,
    cover_url    TEXT,
    reading_time INTEGER NOT NULL DEFAULT 1,
    created_at   TEXT    NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_posts_created  ON posts (created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_posts_category ON posts (category);
`);

function readingTime(text) {
  const words = String(text).trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

function seed() {
  const { total } = db.prepare('SELECT COUNT(*) AS total FROM posts').get();
  if (total > 0) return;

  const posts = require('./seed');
  const insert = db.prepare(`
    INSERT INTO posts (slug, title, summary, content, category, author, cover_url, reading_time, created_at)
    VALUES ($slug, $title, $summary, $content, $category, $author, NULL, $reading_time, $created_at)
  `);
  db.exec('BEGIN');
  for (const p of posts) {
    insert.run({ ...p, reading_time: readingTime(p.content) });
  }
  db.exec('COMMIT');
  console.log(`🌱 Banco populado com ${posts.length} publicações de exemplo.`);
}

seed();

module.exports = { db, readingTime };
