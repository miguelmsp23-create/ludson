// Caderno Verde — servidor Express + API REST
const express = require('express');
const path = require('path');
const { db, readingTime } = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

const CATEGORIES = ['Artigo', 'Tutorial', 'Dica', 'Notícia'];
const LIST_FIELDS = 'id, slug, title, summary, category, author, cover_url, reading_time, created_at';

app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'] }));

// ---------- utilitários ----------
function slugify(text) {
  const base = String(text)
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return base || 'publicacao';
}

function uniqueSlug(title) {
  const base = slugify(title);
  const exists = db.prepare('SELECT 1 FROM posts WHERE slug = ?');
  let slug = base;
  let n = 2;
  while (exists.get(slug)) slug = `${base}-${n++}`;
  return slug;
}

function validatePost(body) {
  const data = {
    title: String(body.title ?? '').trim(),
    author: String(body.author ?? '').trim(),
    category: String(body.category ?? '').trim(),
    summary: String(body.summary ?? '').trim(),
    content: String(body.content ?? '').trim(),
    cover_url: String(body.cover_url ?? '').trim() || null,
  };
  const errors = {};
  if (data.title.length < 5 || data.title.length > 140) errors.title = 'O título deve ter entre 5 e 140 caracteres.';
  if (data.author.length < 2 || data.author.length > 60) errors.author = 'Informe o nome de quem escreve (2 a 60 caracteres).';
  if (!CATEGORIES.includes(data.category)) errors.category = 'Escolha uma categoria válida.';
  if (data.summary.length < 20 || data.summary.length > 280) errors.summary = 'O resumo deve ter entre 20 e 280 caracteres.';
  if (data.content.length < 80) errors.content = 'O conteúdo precisa ter pelo menos 80 caracteres.';
  if (data.cover_url && !/^https?:\/\/\S+$/i.test(data.cover_url)) errors.cover_url = 'A imagem de capa precisa ser um link http(s) válido.';
  return { data, errors };
}

// ---------- rotas da API ----------
app.get('/api/categories', (req, res) => {
  const rows = db.prepare('SELECT category, COUNT(*) AS total FROM posts GROUP BY category').all();
  const counts = Object.fromEntries(rows.map(r => [r.category, r.total]));
  res.json(CATEGORIES.map(name => ({ name, total: counts[name] || 0 })));
});

app.get('/api/posts', (req, res) => {
  const where = [];
  const params = {};
  if (req.query.categoria && CATEGORIES.includes(req.query.categoria)) {
    where.push('category = $category');
    params.category = req.query.categoria;
  }
  if (req.query.q && String(req.query.q).trim()) {
    where.push('(title LIKE $q OR summary LIKE $q OR content LIKE $q)');
    params.q = `%${String(req.query.q).trim()}%`;
  }
  const sql = `SELECT ${LIST_FIELDS} FROM posts
               ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
               ORDER BY created_at DESC, id DESC`;
  res.json(db.prepare(sql).all(params));
});

app.get('/api/posts/:slug', (req, res) => {
  const post = db.prepare('SELECT * FROM posts WHERE slug = ?').get(req.params.slug);
  if (!post) return res.status(404).json({ error: 'Publicação não encontrada.' });

  const related = db.prepare(`
    SELECT ${LIST_FIELDS} FROM posts
    WHERE id <> ? ORDER BY (category = ?) DESC, created_at DESC LIMIT 3
  `).all(post.id, post.category);

  res.json({ ...post, related });
});

app.post('/api/posts', (req, res) => {
  const { data, errors } = validatePost(req.body || {});
  if (Object.keys(errors).length) {
    return res.status(422).json({ error: 'Confira os campos destacados.', errors });
  }
  const slug = uniqueSlug(data.title);
  const result = db.prepare(`
    INSERT INTO posts (slug, title, summary, content, category, author, cover_url, reading_time)
    VALUES ($slug, $title, $summary, $content, $category, $author, $cover_url, $reading_time)
  `).run({ ...data, slug, reading_time: readingTime(data.content) });

  const post = db.prepare('SELECT * FROM posts WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(post);
});

app.delete('/api/posts/:slug', (req, res) => {
  const result = db.prepare('DELETE FROM posts WHERE slug = ?').run(req.params.slug);
  if (result.changes === 0) return res.status(404).json({ error: 'Publicação não encontrada.' });
  res.status(204).end();
});

app.use('/api', (req, res) => res.status(404).json({ error: 'Rota não encontrada.' }));

// Páginas inexistentes caem na página 404 do blog
app.use((req, res) => res.status(404).sendFile(path.join(__dirname, 'public', '404.html')));

app.use((err, req, res, next) => {
  console.error(err);
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'JSON inválido.' });
  res.status(500).json({ error: 'Erro interno do servidor.' });
});

app.listen(PORT, () => {
  console.log(`🌿 Caderno Verde rodando em http://localhost:${PORT}`);
});
