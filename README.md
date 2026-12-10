# 🌿 Caderno Verde — notas de jardinagem urbana

Blog pessoal sobre plantas, hortas em vasos e jardinagem em espaços pequenos.
Visitantes leem os artigos; a pessoa responsável pelo blog escreve novas publicações por um formulário.

## Como rodar

Requisito: **Node.js 22.13 ou superior** (o banco usa o SQLite que já vem embutido no Node — nada de instalação extra).

```bash
npm install
npm start
```

Acesse **http://localhost:3000**. Na primeira execução o banco `data/blog.db` é criado e populado com 6 publicações de exemplo.

## Funcionalidades

- **Página inicial** com publicação em destaque, grade de cards, filtro por categoria (Artigo, Tutorial, Dica, Notícia) e busca por texto.
- **Página do artigo** com conteúdo completo formatado, tempo de leitura, botão de copiar link, exclusão e sugestões de leitura.
- **Área de criação** (`/escrever.html`) com formulário validado no front e no back-end, barra de formatação, pré-visualização ao vivo e rascunho salvo automaticamente no navegador.
- Capa ilustrada gerada automaticamente quando a publicação não tem imagem.
- Layout responsivo (celular, tablet e desktop) e página 404 própria.

## Estrutura

```
server.js        → servidor Express e rotas da API
db.js            → conexão SQLite, criação da tabela e carga inicial
seed.js          → publicações de exemplo
public/
  index.html     → página inicial
  post.html      → leitura de uma publicação
  escrever.html  → formulário de nova publicação
  404.html
  css/style.css  → identidade visual
  js/            → common.js, home.js, post.js, escrever.js
data/blog.db     → banco de dados (gerado automaticamente)
```

## API REST

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/posts?categoria=&q=` | Lista publicações (filtros opcionais) |
| GET | `/api/posts/:slug` | Publicação completa + relacionadas |
| POST | `/api/posts` | Cria publicação (`title`, `author`, `category`, `summary`, `content`, `cover_url?`) |
| DELETE | `/api/posts/:slug` | Exclui publicação |
| GET | `/api/categories` | Categorias com total de publicações |

O conteúdo aceita Markdown simples: `## subtítulo`, `**negrito**`, `*itálico*`, listas com `-` ou `1.`, citações com `>` e links `[texto](https://...)`.
Para recomeçar do zero, apague a pasta `data/`.
