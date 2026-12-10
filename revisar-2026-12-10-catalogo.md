# Revisão — Catálogo de Filmes e Séries (`feature/catalogo`)

- **Data:** 2026-12-10 · **Entrega/apresentação:** terça 15/12/2026
- **Desenvolvedor:** Felipe Cunha (com Claude Code) · **Contas:** pessoais (GitHub `fcunha06`, Supabase, Vercel, SonarCloud)
- **Branch:** `feature/catalogo` → `main`

## Links
- Site: https://catalogo-filmes-eta-one.vercel.app
- Repositório: https://github.com/fcunha06/catalogo-filmes
- SonarCloud: https://sonarcloud.io/project/overview?id=fcunha06_catalogo-filmes
- Design: [docs/superpowers/specs/2026-12-09-catalogo-design.md](docs/superpowers/specs/2026-12-09-catalogo-design.md)
- Plano: [docs/superpowers/plans/2026-12-09-catalogo.md](docs/superpowers/plans/2026-12-09-catalogo.md)
- Contrato da API: [specs/api.md](specs/api.md) · README: [README.md](README.md)
- Slides: [docs/apresentacao/catalogo.pptx](docs/apresentacao/catalogo.pptx) · Roteiro: [docs/apresentacao/roteiro.md](docs/apresentacao/roteiro.md)

## O que mudou
Projeto novo (a `main` só tinha o commit inicial).
- **Banco (Supabase):** tabela `titulos` com CHECKs de domínio, trigger de ano máximo, RLS com 4 políticas por dono, `anon` sem acesso, `authenticated` só com CRUD (`supabase/migrations/20261209000000_titulos.sql`).
- **API (Express 5, Vercel Function):** `GET/POST /api/titulos`, `GET/PUT/DELETE /api/titulos/:id`, `GET /api/health`. JWT do Supabase obrigatório; cliente supabase-js por requisição com a anon key + JWT do usuário (RLS aplica); validação zod; helmet; CORS fixo.
- **Front (React + Vite):** login/cadastro, listagem com paginação, filtros (título, tipo, gênero, situação, ano de/até) e ordenação por coluna, estado na URL, formulário de inclusão/edição, exclusão com confirmação.
- **CI:** GitHub Actions (testes, build, SonarCloud) e keep-alive do Supabase até 31/12/2026.
- **Documentação:** contrato da API, README, slides com prints e roteiro de apresentação.

## Requisitos do trabalho
| Requisito | Onde |
|---|---|
| DBE2 – consulta com paginação, filtros e ordenação | `GET /api/titulos` + tela "Meu catálogo" (slides 3–4) |
| BD2 – incluir, alterar, excluir | `POST/PUT/DELETE /api/titulos` + formulário e botão Excluir (slides 5–6) |
| QSS – relatório SonarQube | SonarCloud: Quality Gate Passed, notas A, 0 bugs/vulnerabilidades/hotspots/code smells, 97,4% de cobertura (slide 7) |

## Como foi testado
- **Automatizados:** backend 75 testes (Jest + supertest, cobertura 97,4%), front 56 testes (Vitest + Testing Library); build do front. Todos verdes no CI do PR #1 (`efbe573`), inclusive SonarCloud.
- **RLS no banco real:** `supabase/tests/rls.sql` rodado no projeto Supabase — "RLS OK" (dois usuários, cada um só vê/altera o seu; rollback no fim). Conferidos `pg_policies` (4 políticas) e grants (`anon` sem nada).
- **Produção (smoke):** login, 13→14 títulos, paginação, filtros, ordenação, edição, cadastro, mensagem de erro de filtro, `/api/health` 200, `/api/titulos` sem login 401.
- **Pós-merge (`122e8bc`, PR #1):** produção publicada pela `main`; `/` 200, `/api/health` 200, `/api/titulos` sem login 401, `X-Frame-Options: DENY` e `frame-ancestors 'none'` ativos; login com senha (PKCE) feito pelo usuário e catálogo carregou os 14 títulos.
- **Cabeçalhos de segurança:** conferidos na prévia `8d9ea6c` (X-Frame-Options DENY, CSP frame-ancestors 'none', nosniff, Referrer-Policy).

## Segurança
- **Ciclo por task:** cada task do plano teve revisão com foco em autorização no servidor/RLS, acesso negado (401/404), validação de entrada, nada sensível em log/resposta/URL e nenhum segredo no código (registros em `.superpowers/sdd/`, fora do git).
- **Branch inteira (S+):**
  - `/security-review`: nenhuma vulnerabilidade de alta confiança.
  - Code review final: pronto para merge; 1 ajuste importante (mensagem do erro de filtro) corrigido em `a8cfbc2`.
  - gitleaks (histórico e pasta): limpo; 1 falso positivo (`sonar.projectKey`, valor público) em `.gitleaksignore`.
  - `npm audit --omit=dev`: 0. SonarCloud: 0 vulnerabilidades, 0 hotspots.
  - Sem mock de autenticação; sem service role; `.env` fora do git.
- **Auditoria final `security-audit`** (perfil quick, run-1, relatório fora do repositório em `~/security-audit-skill/catalogo-filmes/run-1/`):
  - **0 `confirmed`**, 0 rejeitados, validadores passaram.
  - 2 `needs_validation` — ambos **corrigidos na fonte** em `8d9ea6c` com teste: (1) login CSRF/troca de sessão via URL → `detectSessionInUrl: false` + PKCE; (2) clickjacking do botão Excluir → cabeçalhos `X-Frame-Options`/`frame-ancestors` no `vercel.json`.
  - Notas de hardening (não são achados) ficaram como pendências abaixo.

## Decisões
| Decisão | Quem |
|---|---|
| JavaScript; contas pessoais; login por usuário (cada um vê só o seu catálogo) | Felipe |
| Entrega 15/12, tudo pronto até 14/12; roteiro curto; apresentação presencial (sem vídeo) | Felipe |
| Aprovou design, plano e aplicação da migration em produção | Felipe |
| Reescrever o autor dos commits (e-mail da Tradsul → noreply do GitHub) com force push | Felipe |
| Promover o deploy `a8cfbc2` à produção após o incidente | Felipe autorizou |
| Esta atividade não entra na planilha de tempo | Felipe |
| Stack (React/Vite + Express 5 + Supabase + Vercel), API com anon key + JWT (sem service role), estado de filtros na URL | Claude |
| Confirmação de e-mail desligada no Supabase (curso; evita limite de e-mails) | Claude |
| Corrigir os 2 `needs_validation` em vez de só registrar | Claude |
| Atualizar vitest 3→5; não forçar override do `minimatch` do jest | Claude |

## Achados e incidentes
- **Incidente (10/12):** o force push da `main` disparou deploy de produção só com o commit inicial → site 404 por alguns minutos. Corrigido promovendo `a8cfbc2`. Depois do merge deste PR a produção volta a seguir a `main` normalmente.
- **Dependências de desenvolvimento:** 18 vulnerabilidades moderadas no `minimatch` usado pelo jest (só roda em teste/CI, não vai para o site). O SonarCloud mostra isso como "Dependency risks". Sem correção sem downgrade do jest.
- Commit `87cea8d` tem trailer "Claude Sonnet 5.5" (o resto usa Opus 5.5) — cosmético.

## NÃO verificado / pendências
- **Exclusão confirmada em navegador real:** o navegador do app responde "Cancelar" a `confirm()`; só o caminho de cancelar foi testado ao vivo. A exclusão em si está coberta por testes automatizados e será feita ao vivo na apresentação (no seu navegador).
- **Auditoria parcial:** perfil quick; 2 áreas adiadas (ciclo de vida de conta/sessão do Supabase Auth; custo de requisições sem login). Nada de código do alvo foi executado pela auditoria (sem sandbox no Windows). A auditoria não foi re-rodada após `8d9ea6c`/`5bb3359`; as correções foram verificadas por teste e por cabeçalhos na prévia.
- **Hardening sugerido (não feito):** fixar actions por SHA e limitar `SONAR_TOKEN` ao passo do Sonar; grant de UPDATE por coluna (hoje o dono pode mudar `criado_em` dos próprios títulos via PostgREST direto); limite de `pagina` e de tamanho de `titulo` no servidor; CSP completa no site.
- **Configurações do responsável:** conferir no GitHub "Send secrets to workflows from fork pull requests" desligado; conferir Site URL/Redirect URLs do Supabase Auth (não usados hoje, pois a confirmação de e-mail está desligada).
- **Limite do plano gratuito do Supabase:** projeto pausa após 7 dias sem uso; o keep-alive pinga a cada 2 dias até 31/12/2026.
- Acessibilidade: foco vai para o corpo da página se uma edição tira a linha da página atual (menor).
