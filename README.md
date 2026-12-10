# Catálogo de Filmes e Séries

Site para cada pessoa organizar os filmes e séries que assistiu ou quer assistir, com login próprio e catálogo privado.

## Links

- Site: https://catalogo-filmes-eta-one.vercel.app
- Repositório: https://github.com/fcunha06/catalogo-filmes
- SonarCloud: https://sonarcloud.io/project/overview?id=fcunha06_catalogo-filmes
- Slides: (link a adicionar)

## Requisitos atendidos

- **DBE2** (consulta com paginação, filtros e ordenação): tela "Meu catálogo" e `GET /api/titulos`, executados no SQL do Postgres (`backend/src/repository/supabaseRepo.js`, `backend/src/validation/dominio.js`).
- **BD2** (inclusão, alteração e exclusão): formulário e botões da tela "Meu catálogo" e rotas `POST`, `PUT` e `DELETE /api/titulos` (`backend/src/routes/titulos.js`).
- **QSS** (relatório de qualidade e vulnerabilidades): SonarCloud analisa o código do backend (`backend/src`), com cobertura do Jest, a cada push via GitHub Actions (`sonar-project.properties`, `.github/workflows/`).

## Funcionalidades

- Criar conta e entrar com e-mail e senha.
- Cadastrar, editar e excluir títulos (nome, tipo, gênero, ano, avaliação de 1 a 5, situação).
- Listagem paginada no servidor, com busca por título, filtros (tipo, gênero, situação, ano de/até) e ordenação por título, ano, avaliação ou data de criação.
- Filtros e página guardados na URL.
- Cada usuário vê apenas o próprio catálogo.

## Arquitetura

```
 Navegador
     |
     v
React + Vite (Vercel, estático)
     |  login (supabase-js)            Authorization: Bearer <JWT>
     |------------------------+---------------------------+
     v                        v                           
Supabase Auth          API Express (Vercel Function, /api/*)
                              |  anon key + JWT do usuário
                              v
                     Supabase Postgres (RLS por user_id)
```

Contrato da API: [specs/api.md](specs/api.md). Design: [docs/superpowers/specs/2026-12-09-catalogo-design.md](docs/superpowers/specs/2026-12-09-catalogo-design.md).

## Tecnologias

- Frontend: React 19, Vite, supabase-js, Vitest e Testing Library.
- Backend: Node 22, Express 5, zod, helmet, cors, supabase-js, Jest e supertest.
- Dados e login: Supabase (Postgres + Auth).
- Hospedagem e CI: Vercel, GitHub Actions, SonarCloud.

## Segurança

- Login por usuário (Supabase Auth); a API valida o token a cada requisição.
- RLS no Postgres: política `user_id = auth.uid()` para select, insert, update e delete.
- A API usa a chave anon com o JWT do usuário; **não existe chave service role** no projeto.
- Entrada validada com zod (query e corpo), com lista fixa de valores; `user_id` e `id` do corpo são ignorados.
- `helmet`, CORS restrito a `CORS_ORIGIN`, corpo limitado a 100 kb, erros 500 genéricos.
- Título de outro usuário responde 404 (não revela existência).
- Testes de acesso negado (401 e 404 entre usuários) no backend.
- Segredos fora do repositório (`.env` no `.gitignore`).

## Como rodar localmente

Requisitos: Node >= 22 e um projeto Supabase seu.

```bash
npm ci
cp .env.example .env
cp frontend/.env.example frontend/.env
# preencha os dois .env (veja a tabela abaixo)
```

1. No seu projeto Supabase, aplique os arquivos de `supabase/migrations/` (SQL Editor ou CLI).
2. Em Authentication, desligue a confirmação de e-mail para criar contas sem enviar e-mail.
3. Suba a API (porta 3000) e o front, em dois terminais:

```bash
npm run dev -w backend
npm run dev -w frontend
```

## Variáveis de ambiente

| Variável | Arquivo | Uso |
|---|---|---|
| `SUPABASE_URL` | `.env` (e Vercel) | URL do projeto Supabase, usada pela API |
| `SUPABASE_ANON_KEY` | `.env` (e Vercel) | chave anon (pública), usada pela API com o JWT do usuário |
| `CORS_ORIGIN` | `.env` (e Vercel) | origem do site autorizada a chamar a API |
| `VITE_SUPABASE_URL` | `frontend/.env` (e Vercel) | URL do projeto Supabase, usada pelo navegador |
| `VITE_SUPABASE_ANON_KEY` | `frontend/.env` (e Vercel) | chave anon (pública), usada pelo navegador |

Opcional: `PORT` (padrão 3000) para a API local; variável de repositório `SITE_URL` no GitHub para o keep-alive.

## Testes

```bash
npm test -w backend            # Jest, com relatório de cobertura (backend/coverage/)
npm test -w frontend -- --run  # Vitest, execução única
```

Os testes do backend usam um repositório falso em memória (sem rede).

## Qualidade

- O workflow `.github/workflows/` roda testes, build do front e, se houver `SONAR_TOKEN`, o SonarCloud.
- `sonar-project.properties` analisa `backend/src` e lê a cobertura `backend/coverage/lcov.info`.
- Um segundo workflow chama `/api/health` a cada 2 dias para o Supabase gratuito não pausar (até 31/12/2026).

## Estrutura de pastas

```
api/index.js      entrada serverless da API (Vercel)
backend/src/      app, rotas, validação (zod), repositório, auth
backend/test/     testes do backend (Jest)
frontend/src/     React: páginas, componentes, cliente da API
supabase/migrations/  tabela titulos e RLS
specs/api.md      contrato da API
docs/superpowers/ design e plano
vercel.json       build e rewrites
sonar-project.properties
.github/workflows/  CI e keep-alive
```
