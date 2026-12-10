// Funções compartilhadas por todas as páginas do Caderno Verde.

async function api(path, options = {}) {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || 'Algo deu errado.');
    err.status = res.status;
    err.errors = data.errors || {};
    throw err;
  }
  return data;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// Datas do SQLite vêm em UTC no formato "AAAA-MM-DD HH:MM:SS".
function parseDate(value) {
  return new Date(String(value).replace(' ', 'T') + 'Z');
}

function formatDate(value) {
  return parseDate(value).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
}

function formatDateShort(value) {
  return parseDate(value).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', '');
}

const CATEGORY_CLASS = { Artigo: 'cat-artigo', Tutorial: 'cat-tutorial', Dica: 'cat-dica', 'Notícia': 'cat-noticia' };
const categoryClass = (c) => CATEGORY_CLASS[c] || 'cat-artigo';

// ---------- Markdown simplificado (seguro: o HTML é escapado antes) ----------
function renderInline(text) {
  return text
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
}

function renderMarkdown(src) {
  const blocks = escapeHtml(src).replace(/\r\n/g, '\n').split(/\n{2,}/);
  return blocks.map((block) => {
    const b = block.trim();
    if (!b) return '';
    const lines = b.split('\n');
    if (b.startsWith('### ')) return `<h3>${renderInline(b.slice(4))}</h3>`;
    if (b.startsWith('## ')) return `<h2>${renderInline(b.slice(3))}</h2>`;
    if (lines.every((l) => l.startsWith('&gt; ')))
      return `<blockquote>${renderInline(lines.map((l) => l.slice(5)).join('<br>'))}</blockquote>`;
    if (lines.every((l) => /^[-*] /.test(l)))
      return `<ul>${lines.map((l) => `<li>${renderInline(l.slice(2))}</li>`).join('')}</ul>`;
    if (lines.every((l) => /^\d+\. /.test(l)))
      return `<ol>${lines.map((l) => `<li>${renderInline(l.replace(/^\d+\. /, ''))}</li>`).join('')}</ol>`;
    return `<p>${renderInline(lines.join('<br>'))}</p>`;
  }).join('\n');
}

// ---------- Capa ilustrada gerada (usada quando não há imagem) ----------
const LEAF_PATHS = [
  'M0,-50 C28,-30 28,30 0,50 C-28,30 -28,-30 0,-50 Z',
  'M0,-55 C40,-20 20,40 0,55 C-20,40 -40,-20 0,-55 Z',
  'M0,-45 C35,-45 35,10 0,45 C-35,10 -35,-45 0,-45 Z',
];

function seeded(seed) {
  let s = seed % 2147483647 || 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function coverSVG(post) {
  const rnd = seeded((post.id || 7) * 9301 + String(post.title || '').length * 49297);
  let leaves = '';
  for (let i = 0; i < 7; i++) {
    const x = Math.round(rnd() * 400);
    const y = Math.round(rnd() * 240);
    const r = Math.round(rnd() * 360);
    const s = (0.6 + rnd() * 1.1).toFixed(2);
    const d = LEAF_PATHS[i % LEAF_PATHS.length];
    const op = (0.18 + rnd() * 0.35).toFixed(2);
    leaves += `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})" opacity="${op}">
      <path d="${d}" fill="currentColor"/>
      <path d="M0,-48 L0,48" stroke="var(--cover-vein)" stroke-width="1.6" fill="none"/>
    </g>`;
  }
  return `<svg class="cover-art" viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${leaves}</svg>`;
}

function coverHTML(post, extraClass = '') {
  const cls = `cover ${categoryClass(post.category)} ${extraClass}`;
  if (post.cover_url) {
    return `<div class="${cls}"><img src="${escapeHtml(post.cover_url)}" alt="" loading="lazy"
      onerror="this.parentElement.insertAdjacentHTML('beforeend', coverSVG(${escapeHtml(JSON.stringify({ id: post.id, title: post.title }))})); this.remove();"></div>`;
  }
  return `<div class="${cls}">${coverSVG(post)}</div>`;
}

function postCardHTML(post) {
  return `
    <article class="card">
      <a class="card-link" href="/post.html?slug=${encodeURIComponent(post.slug)}" aria-label="Ler: ${escapeHtml(post.title)}">
        ${coverHTML(post)}
        <div class="card-body">
          <span class="tag ${categoryClass(post.category)}">${escapeHtml(post.category)}</span>
          <h3 class="card-title">${escapeHtml(post.title)}</h3>
          <p class="card-summary">${escapeHtml(post.summary)}</p>
          <p class="meta"><span>${formatDateShort(post.created_at)}</span><span aria-hidden="true">·</span><span>${post.reading_time} min de leitura</span></p>
        </div>
      </a>
    </article>`;
}

function toast(message, type = 'ok') {
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.setAttribute('role', 'status');
  el.textContent = message;
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 300); }, 3000);
}

// Ano no rodapé
document.querySelectorAll('[data-year]').forEach((el) => (el.textContent = new Date().getFullYear()));
