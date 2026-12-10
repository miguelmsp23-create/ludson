// Página inicial: lista, filtros por categoria e busca.
const state = { categoria: '', q: '' };
const $posts = document.getElementById('posts');
const $featured = document.getElementById('featured');
const $chips = document.getElementById('chips');
const $title = document.getElementById('list-title');
const $form = document.getElementById('search-form');
const $q = document.getElementById('q');

// Lê filtros da URL (permite compartilhar links filtrados)
const params = new URLSearchParams(location.search);
state.categoria = params.get('categoria') || '';
state.q = params.get('q') || '';
$q.value = state.q;
if (params.get('removido')) toast('Publicação excluída.');

async function loadChips() {
  const cats = await api('/api/categories');
  const total = cats.reduce((s, c) => s + c.total, 0);
  const all = [{ name: '', label: 'Tudo', total }, ...cats.map((c) => ({ ...c, label: c.name }))];
  $chips.innerHTML = all.map((c) => `
    <button type="button" role="tab" class="chip ${c.name ? categoryClass(c.name) : ''}"
      data-cat="${escapeHtml(c.name)}" aria-selected="${c.name === state.categoria}">
      ${escapeHtml(c.label)} <span>${c.total}</span>
    </button>`).join('');
}

function featuredHTML(post) {
  return `
    <article class="featured">
      <a href="/post.html?slug=${encodeURIComponent(post.slug)}" class="featured-link">
        ${coverHTML(post, 'cover-lg')}
        <div class="featured-body">
          <p class="eyebrow">Publicação mais recente</p>
          <span class="tag ${categoryClass(post.category)}">${escapeHtml(post.category)}</span>
          <h2>${escapeHtml(post.title)}</h2>
          <p>${escapeHtml(post.summary)}</p>
          <p class="meta"><span>${escapeHtml(post.author)}</span><span aria-hidden="true">·</span><span>${formatDate(post.created_at)}</span><span aria-hidden="true">·</span><span>${post.reading_time} min</span></p>
          <span class="read-more">Ler publicação →</span>
        </div>
      </a>
    </article>`;
}

async function loadPosts() {
  const qs = new URLSearchParams();
  if (state.categoria) qs.set('categoria', state.categoria);
  if (state.q) qs.set('q', state.q);
  history.replaceState(null, '', qs.toString() ? `/?${qs}` : '/');

  try {
    const posts = await api(`/api/posts?${qs}`);
    const filtering = state.categoria || state.q;

    if (!posts.length) {
      $featured.innerHTML = '';
      $title.textContent = 'Nada por aqui';
      $posts.innerHTML = `
        <div class="empty">
          <p class="empty-icon" aria-hidden="true">🌱</p>
          <p>${filtering ? 'Nenhuma publicação encontrada com esses filtros.' : 'Ainda não há publicações. Que tal plantar a primeira?'}</p>
          <a class="btn btn-primary" href="${filtering ? '/' : '/escrever.html'}">${filtering ? 'Limpar filtros' : 'Escrever publicação'}</a>
        </div>`;
      return;
    }

    let list = posts;
    if (!filtering) {
      $featured.innerHTML = featuredHTML(posts[0]);
      list = posts.slice(1);
      $title.textContent = 'Publicações recentes';
    } else {
      $featured.innerHTML = '';
      const parts = [];
      if (state.categoria) parts.push(state.categoria);
      if (state.q) parts.push(`“${state.q}”`);
      $title.textContent = `${posts.length} resultado${posts.length > 1 ? 's' : ''} · ${parts.join(' · ')}`;
    }
    $posts.innerHTML = list.map(postCardHTML).join('');
  } catch (err) {
    $posts.innerHTML = `<div class="empty"><p>Não foi possível carregar as publicações. ${escapeHtml(err.message)}</p></div>`;
  }
}

$chips.addEventListener('click', (e) => {
  const btn = e.target.closest('.chip');
  if (!btn) return;
  state.categoria = btn.dataset.cat;
  $chips.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-selected', c === btn));
  loadPosts();
});

$form.addEventListener('submit', (e) => {
  e.preventDefault();
  state.q = $q.value.trim();
  loadPosts();
});

$q.addEventListener('search', () => { if (!$q.value) { state.q = ''; loadPosts(); } });

loadChips().catch(() => {});
loadPosts();
