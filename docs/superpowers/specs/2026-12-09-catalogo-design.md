# Catálogo de Filmes e Séries — Design

Data: 2026-12-09 · Branch: `feature/catalogo`

## Intenção

Trabalho de curso: um site para a pessoa organizar os filmes e séries que assistiu ou quer assistir.
A avaliação cobra três requisitos e três entregáveis:

| Requisito | O que precisa aparecer |
|---|---|
| DBE2 | Consulta com paginação, filtros e ordenação |
| BD2 | Inclusão, alteração e exclusão |
| QSS | Relatório SonarQube (qualidade e vulnerabilidades) do código do **backend** |

Entregáveis: link do GitHub, slides com evidências de cada requisito, site publicado e funcional.
Prioridade: cumprir os requisitos obrigatórios com folga, sem enfeite.

## Objetivos

- Cada usuário cria conta (e-mail e senha) e vê **apenas o próprio catálogo**. *(decisão do usuário)*
- CRUD completo de títulos: título, tipo (filme/série), gênero, ano de lançamento, avaliação pessoal, situação.
- Listagem paginada no servidor, com filtros e ordenação aplicados no SQL.
- Backend com testes automatizados e cobertura enviada ao SonarCloud; relatório limpo (sem vulnerabilidade/bug aberto).
- Site publicado no Vercel; banco no Supabase; código no GitHub. **Tudo em contas pessoais do usuário**, nunca da Tradsul. *(decisão do usuário)*

## Não-objetivos

- Busca em APIs externas (TMDB, IMDb), capas e pôsteres.
- Compartilhar catálogos entre usuários, perfis públicos, recomendações.
- Recuperação de senha customizada, login social.
- App mobile; internacionalização (interface só em português).

## Anti-objetivos (falharia mesmo "funcionando")

- Um usuário consegue ver, alterar ou apagar título de outro.
- Paginação/filtro feitos só no navegador (DBE2 exige consulta no servidor).
- Segredo (chave service role, senha do banco) no código, no repositório ou no front-end.
- Site que "dorme" ou cai na hora da apresentação.

## Restrições

- JavaScript (sem linguagem imposta pelo curso). *(decisão do usuário)*
- Hospedagem gratuita: Vercel (front + API serverless) e Supabase free (Postgres + Auth).
- Login no GitHub, Vercel e Supabase é feito **pelo usuário**, quando eu avisar. *(decisão do usuário)*
- Processo Tradsul: TDD, ciclo de segurança por task, `security-audit` no fim, documento de revisão.

## Abordagens consideradas

| | Abordagem | Prós | Contras |
|---|---|---|---|
| **A (escolhida)** | API Express + React (Vite) no mesmo repo, ambos no Vercel; Postgres + Auth no Supabase | Backend separado e fácil de analisar no Sonar; não dorme; custo zero | Duas pastas e dois `package.json` |
| B | Express servindo HTML/JS simples, no Render | Menos peças | Plano grátis dorme (~30 s na 1ª visita), ruim na apresentação |
| C | Next.js full-stack | Um projeto só | Backend misturado ao front; relatório do Sonar "do backend" fica confuso |

Descartada: SQLite em arquivo (não persiste em Vercel/Render grátis).
Usuário escolheu **A**. Controle de acesso: contas por usuário (opção recomendada, escolhida pelo usuário) contra catálogo aberto (vandalismo) ou senha única de admin.

## Design

### Estrutura do repositório

```
catalogo-filmes/
  backend/        API Express (escopo do Sonar)
    src/  app.js, routes/, validation/, repository/, auth/
    test/
    api/index.js  entrada serverless do Vercel
  frontend/       React + Vite
  supabase/       migrations SQL (tabela + RLS)
  docs/, specs/   design, plano, contrato da API
  sonar-project.properties
  vercel.json
```

### Modelo de dados — tabela `titulos`

| Coluna | Tipo | Regra |
|---|---|---|
| id | uuid PK | `gen_random_uuid()` |
| user_id | uuid | FK `auth.users`, obrigatório, `on delete cascade` |
| titulo | text | 1–200 caracteres, obrigatório |
| tipo | text | `filme` \| `serie` *(minha decisão: o enunciado fala em filmes **e** séries)* |
| genero | text | lista fixa *(minha decisão)*: acao, animacao, aventura, comedia, documentario, drama, fantasia, ficcao_cientifica, romance, suspense, terror, outro |
| ano | int | 1888 até ano atual + 5 |
| avaliacao | int, nulo | 1–5 *(minha decisão: estrelas)*; opcional |
| situacao | text | `nao_assistido` \| `assistindo` \| `assistido` |
| criado_em, atualizado_em | timestamptz | automáticos |

Índice em `(user_id, criado_em)`. CHECK constraints espelham as regras acima.
**RLS ligado** com política `user_id = auth.uid()` para select/insert/update/delete (defesa em profundidade).

### API (todas as rotas exigem `Authorization: Bearer <jwt do Supabase>`)

| Método | Rota | Resposta |
|---|---|---|
| GET | `/api/titulos` | `{ dados, pagina, tamanho, total, totalPaginas }` |
| GET | `/api/titulos/:id` | título ou 404 |
| POST | `/api/titulos` | 201 + título |
| PUT | `/api/titulos/:id` | 200 + título |
| DELETE | `/api/titulos/:id` | 204 |
| GET | `/api/health` | 200 (pública) |

Query da listagem: `pagina` (≥1, padrão 1), `tamanho` (1–50, padrão 10), filtros `titulo` (contém, sem diferenciar maiúsculas), `tipo`, `genero`, `situacao`, `anoMin`, `anoMax`; `ordenarPor` ∈ {titulo, ano, avaliacao, criado_em} (padrão criado_em), `ordem` ∈ {asc, desc} (padrão desc). Qualquer valor fora da lista → 400 com mensagem.

Erros: 400 (validação, lista de campos), 401 (sem token / token inválido), 404 (não existe **ou é de outro usuário** — não revelar existência), 500 genérico sem detalhes internos.

Acesso aos dados *(minha decisão)*: a API cria um cliente `supabase-js` por requisição com a **anon key + o JWT do usuário**, então o RLS do Postgres vale também na API; nenhuma chave service role no backend. A API também valida o token (`auth.getUser`) antes de qualquer consulta.

Camadas: rotas → validação (schemas, ex. `zod`) → repositório. O repositório é injetado, então os testes rodam com um repositório falso em memória (Jest + supertest), sem rede. Políticas RLS conferidas por script SQL de teste no projeto Supabase de desenvolvimento.

Segurança HTTP: `helmet`, CORS restrito ao domínio do site, limite de tamanho do corpo, sem logar corpo/token.

### Front-end (React + Vite)

- Telas: **Entrar / Criar conta** → **Meu catálogo**.
- Meu catálogo: barra de filtros (busca por título, tipo, gênero, situação, ano de/até), tabela com cabeçalhos clicáveis para ordenar, paginação (anterior/próxima, "página X de Y", seletor de tamanho), botão "Novo".
- Formulário (modal ou painel) para incluir/editar; exclusão com confirmação.
- Estado de filtros/página na URL (permite print direto para os slides).
- Login via `supabase-js` no navegador (anon key é pública por design); o token vai no header das chamadas à API.
- Confirmação de e-mail **desligada** no Supabase *(minha decisão: o plano grátis limita envio de e-mails e o avaliador precisa conseguir criar conta na hora)*.

### Qualidade e evidências

- SonarCloud ligado ao repositório GitHub público, analisando `backend/`, com cobertura `lcov` do Jest (GitHub Action).
- Meta: Quality Gate aprovado, 0 vulnerabilidades, 0 bugs, cobertura do backend ≥ 80%.
- Slides: um slide por requisito com prints (listagem paginada/filtrada/ordenada; incluir/editar/excluir; painel do SonarCloud), mais arquitetura e links.

### Decisões após revisão (minhas, corrigíveis)

- **Rubrica:** BD2/DBE2 seguem o texto do enunciado (CRUD e consulta paginada/filtrada/ordenada); sem stack ou procedures exigidas (usuário confirmou que não há stack imposta).
- **Um projeto Supabase só**, usado pelo site publicado. Migrations versionadas em `supabase/`; aplicar SQL só com aprovação do usuário (dono do projeto). Testes de RLS rodam nele com duas contas de teste.
- **Supabase pausa após ~7 dias sem uso:** GitHub Action agendada chama `/api/health` (que faz uma consulta leve ao banco) a cada 2 dias, até 31/12/2026 (folga após a apresentação).
- **Prazo:** entrega/apresentação em **terça, 15/12/2026**. Site, repositório, relatório Sonar e slides prontos até segunda, 14/12, para sobrar um dia de folga.
- **Sem conta de demonstração compartilhada:** o avaliador cria a própria conta. Senha nenhuma vai para slides ou README. Prints dos slides vêm de uma conta de teste com dados de exemplo.
- **Front-end com testes leves:** Vitest + Testing Library para filtros/paginação, formulário e cliente da API. A meta de cobertura e o Sonar continuam só no backend.

## Fica a critério do builder

- Biblioteca de validação, estilo visual (CSS simples, sem framework pesado), nomes internos.
- Seed opcional de exemplos para a conta de demonstração.
- Formato dos slides (o pedido não fixa ferramenta).

## Pontos que dependem de login do usuário

GitHub (criar repo, SonarCloud), Supabase (criar projeto, aplicar migration, desligar confirmação de e-mail), Vercel (criar projeto, variáveis de ambiente). Avisar o usuário antes de cada um.
