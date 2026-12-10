// Página de leitura de uma publicação.
const slug = new URLSearchParams(location.search).get('slug');
const $post = document.getElementById('post');

function notFound() {
  document.title = 'Não encontrada — Caderno Verde';
  $post.innerHTML = `
    <div class="empty">
      <p class="empty-icon" aria-hidden="true">🍂</p>
      <h1>Publicação não encontrada</h1>
      <p>Talvez ela tenha sido removida ou o link esteja incorreto.</p>
      <a class="btn btn-primary" href="/">Voltar ao início</a>
    </div>`;
}

async function load() {
  if (!slug) return notFound();
  let post;
  try {
    post = await api(`/api/posts/${encodeURIComponent(slug)}`);
  } catch (err) {
    if (err.status === 404) return notFound();
    $post.innerHTML = `<div class="empty"><p>Erro ao carregar: ${escapeHtml(err.message)}</p></div>`;
    return;
  }

  document.title = `${post.title} — Caderno Verde`;
  $post.innerHTML = `
    <nav class="breadcrumb" aria-label="Você está em">
      <a href="/">Início</a> <span aria-hidden="true">/</span>
      <a href="/?categoria=${encodeURIComponent(post.category)}">${escapeHtml(post.category)}</a>
    </nav>
    <article class="article">
      <header class="article-header">
        <span class="tag ${categoryClass(post.category)}">${escapeHtml(post.category)}</span>
        <h1>${escapeHtml(post.title)}</h1>
        <p class="lead">${escapeHtml(post.summary)}</p>
        <div class="byline">
          <span class="avatar" aria-hidden="true">${escapeHtml(post.author.trim().charAt(0).toUpperCase())}</span>
          <div>
            <strong>${escapeHtml(post.author)}</strong>
            <p class="meta"><time datetime="${parseDate(post.created_at).toISOString()}">${formatDate(post.created_at)}</time><span aria-hidden="true">·</span><span>${post.reading_time} min de leitura</span></p>
          </div>
        </div>
      </header>
      ${coverHTML(post, 'cover-article')}
      <div class="prose">${renderMarkdown(post.content)}</div>
      <footer class="article-footer">
        <button type="button" class="btn btn-ghost" id="share">🔗 Copiar link</button>
        <button type="button" class="btn btn-danger" id="delete">Excluir publicação</button>
      </footer>
    </article>`;

  document.getElementById('share').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      toast('Link copiado!');
    } catch {
      toast('Não foi possível copiar o link.', 'error');
    }
  });

  document.getElementById('delete').addEventListener('click', async () => {
    if (!confirm(`Excluir "${post.title}"? Essa ação não pode ser desfeita.`)) return;
    try {
      await api(`/api/posts/${encodeURIComponent(post.slug)}`, { method: 'DELETE' });
      location.href = '/?removido=1';
    } catch (err) {
      toast(err.message, 'error');
    }
  });

  if (post.related.length) {
    document.getElementById('related').innerHTML = post.related.map(postCardHTML).join('');
    document.getElementById('related-wrap').hidden = false;
  }

  if (new URLSearchParams(location.search).get('novo')) {
    toast('Publicação criada com sucesso! 🌱');
    history.replaceState(null, '', `/post.html?slug=${encodeURIComponent(post.slug)}`);
  }
}

load();
