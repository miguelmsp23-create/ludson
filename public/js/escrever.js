// Formulário de criação de publicações, com pré-visualização ao vivo.
const $form = document.getElementById('post-form');
const $alert = document.getElementById('form-alert');
const $submit = document.getElementById('submit');
const $content = document.getElementById('content');
const $summary = document.getElementById('summary');
const $previewCard = document.getElementById('preview-card');
const $previewBody = document.getElementById('preview-body');

const DRAFT_KEY = 'caderno-verde:rascunho';

// Recupera rascunho e o nome do autor
try {
  const draft = JSON.parse(localStorage.getItem(DRAFT_KEY) || '{}');
  for (const [k, v] of Object.entries(draft)) if ($form.elements[k]) $form.elements[k].value = v;
} catch {}

function formData() {
  return Object.fromEntries(new FormData($form).entries());
}

function updatePreview() {
  const d = formData();
  document.getElementById('summary-count').textContent = `${$summary.value.length}/280`;
  const fake = {
    id: 1, slug: '#',
    title: d.title || 'Título da publicação',
    summary: d.summary || 'O resumo aparece aqui, logo abaixo do título.',
    category: d.category || 'Artigo',
    cover_url: /^https?:\/\//.test(d.cover_url) ? d.cover_url : null,
    created_at: new Date().toISOString().slice(0, 19).replace('T', ' '),
    reading_time: Math.max(1, Math.ceil((d.content || '').trim().split(/\s+/).filter(Boolean).length / 200)),
  };
  $previewCard.innerHTML = postCardHTML(fake).replace(/href="[^"]*"/, 'href="#" tabindex="-1"');
  $previewBody.innerHTML = d.content ? renderMarkdown(d.content) : '<p class="hint">O conteúdo formatado aparece aqui.</p>';
  localStorage.setItem(DRAFT_KEY, JSON.stringify(d));
}

function clearErrors() {
  $alert.hidden = true;
  $form.querySelectorAll('[data-error]').forEach((el) => (el.textContent = ''));
  $form.querySelectorAll('.invalid').forEach((el) => el.classList.remove('invalid'));
}

function showErrors(message, errors = {}) {
  $alert.textContent = message;
  $alert.hidden = false;
  for (const [field, msg] of Object.entries(errors)) {
    const el = $form.querySelector(`[data-error="${field}"]`);
    if (el) el.textContent = msg;
    $form.elements[field]?.classList.add('invalid');
  }
  const first = Object.keys(errors)[0];
  (first ? $form.elements[first] : $alert).focus?.();
}

// Barra de formatação Markdown
const MD = {
  h2: (s) => `\n\n## ${s || 'Subtítulo'}\n\n`,
  bold: (s) => `**${s || 'texto'}**`,
  italic: (s) => `*${s || 'texto'}*`,
  ul: (s) => `\n\n${(s || 'item').split('\n').map((l) => `- ${l}`).join('\n')}\n\n`,
  ol: (s) => `\n\n${(s || 'item').split('\n').map((l, i) => `${i + 1}. ${l}`).join('\n')}\n\n`,
  quote: (s) => `\n\n> ${s || 'citação'}\n\n`,
  link: (s) => `[${s || 'texto do link'}](https://)`,
};

document.querySelector('.md-toolbar').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-md]');
  if (!btn) return;
  const { selectionStart: a, selectionEnd: b, value } = $content;
  const insert = MD[btn.dataset.md](value.slice(a, b));
  $content.setRangeText(insert, a, b, 'end');
  $content.value = $content.value.replace(/\n{3,}/g, '\n\n').replace(/^\n+/, '');
  $content.focus();
  updatePreview();
});

$form.addEventListener('input', (e) => {
  e.target.classList.remove('invalid');
  updatePreview();
});

$form.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearErrors();
  $submit.disabled = true;
  $submit.textContent = 'Publicando…';
  try {
    const post = await api('/api/posts', { method: 'POST', body: JSON.stringify(formData()) });
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ author: post.author }));
    location.href = `/post.html?slug=${encodeURIComponent(post.slug)}&novo=1`;
  } catch (err) {
    showErrors(err.message, err.errors);
    $submit.disabled = false;
    $submit.textContent = 'Publicar';
  }
});

updatePreview();
