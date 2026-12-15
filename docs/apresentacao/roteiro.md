# Roteiro de apresentação presencial – Catálogo de Filmes e Séries | Felipe Ferreira

**Duração:** cerca de 4 minutos + perguntas
**Slides:** `docs/apresentacao/catalogo.pptx` (10 slides; as falas abaixo também estão nas anotações de cada slide — use o "Modo de exibição do apresentador" do PowerPoint para lê-las)

## Antes de apresentar (no dia)

- [ ] Abrir o site e **entrar com a conta de teste** antes de começar: https://catalogo-filmes-eta-one.vercel.app (assim você não digita senha na frente da turma).
- [ ] Conferir que há **cerca de 14 títulos** (3 páginas com 5 por página).
- [ ] Deixar abertas, nesta ordem, as abas: **site**, **SonarCloud** (https://sonarcloud.io/project/overview?id=fcunha06_catalogo-filmes), **GitHub** (https://github.com/fcunha06/catalogo-filmes) e os **slides**.
- [ ] Testar o computador/projetor da sala: resolução, internet e se o navegador abre o site.
- [ ] Zoom do navegador em **125%** (projetor: letras maiores).
- [ ] Silenciar notificações (Windows: "Não incomodar").
- [ ] Ter o `.pptx` também num pendrive ou e-mail, caso precise usar outro computador.
- [ ] Nunca mostrar senha, `.env` ou chaves na tela.

## Roteiro

| # | Tempo | Na tela | O que falar |
|---|-------|---------|-------------|
| 1 | 0:00–0:15 | Slide 1 (capa) | "Este é o Catálogo de Filmes e Séries, um site para cadastrar e acompanhar o que você assiste. Vou mostrar como ele atende aos requisitos DBE2, BD2 e QSS." |
| 2 | 0:15–0:35 | Slide 2 (arquitetura) | "O front é React com Vite, publicado na Vercel. Ele chama uma API em Node.js com Express, que também roda na Vercel. Os dados ficam no Supabase, com Postgres e login. Cada usuário só vê os próprios títulos." |
| 3 | 0:35–1:35 | **Site ao vivo – DBE2** | Passos abaixo. |
| 4 | 1:35–2:30 | **Site ao vivo – BD2** | Passos abaixo. |
| 5 | 2:30–3:00 | Aba do **SonarCloud**, depois slide 7 | "Requisito QSS: o SonarCloud analisa o backend a cada envio de código. O Quality Gate passou, com nota A em segurança, confiabilidade e manutenibilidade: zero vulnerabilidades, zero bugs e 97,4% de cobertura de testes." |
| 6 | 3:00–3:25 | Slide 8 | "Sobre segurança: o banco usa Row Level Security, então um usuário não enxerga nem altera os títulos de outro. Sem login, a API responde 401. E são 131 testes automatizados rodando no GitHub Actions a cada envio." |
| 7 | 3:25–3:40 | Slide 9 (conclusão) | "Resumindo: DBE2, BD2 e QSS atendidos. Os links do site, do código e do relatório do SonarCloud estão aqui. Fico à disposição para perguntas." |
| 8 | 3:40 | Slide 10 (agradecimento) | "Obrigado pela atenção!" — deixar este slide na tela durante as perguntas. |

### Cena 3 – DBE2 ao vivo (0:35–1:35)

| Na tela | O que falar |
|---------|-------------|
| Mostrar a lista. Em "Por página", trocar para **5**. | "Esta é a consulta. Posso escolher quantos títulos aparecem por página: 5, 10, 20 ou 50." |
| Clicar em **Próxima** até "Página 2 de 3", depois em **Anterior**. | "Aqui navego entre as páginas. A paginação é feita no servidor: a API devolve só a página pedida." |
| Filtrar: Tipo **Filme**, Situação **Assistido**, Gênero **Ficção científica**, "Ano de" **2000**. | "Agora os filtros: por tipo, situação, gênero e faixa de ano. A lista atualiza na hora." |
| Clicar no cabeçalho **Avaliação** (duas vezes). | "Para ordenar, clico na coluna. Outro clique inverte a ordem." |
| Apontar para a **barra de endereço**; apertar F5. | "Filtros, página e ordem ficam na URL. Se eu recarregar, tudo continua igual." |
| Clicar em **Limpar filtros**. Digitar "Ano de" **2010** e "Ano até" **2000**. | "E se eu pedir um ano mínimo maior que o máximo, o site explica o erro em vez de quebrar." |

### Cena 4 – BD2 ao vivo (1:35–2:30)

| Na tela | O que falar |
|---------|-------------|
| Clicar em **Limpar filtros**. | "Agora o BD2: incluir, alterar e excluir." |
| **Novo título** → "Matrix", Filme, Ficção científica, 1999, avaliação 5, Assistido → **Salvar**. | "Para incluir, clico em Novo título, preencho e salvo. O título novo aparece no topo da lista." |
| No Matrix, **Editar** → avaliação **4**, situação **Assistindo** → **Salvar**. | "Para alterar, clico em Editar. O formulário já vem preenchido. Mudo e salvo." |
| No Matrix, **Excluir** → confirmar com **OK**. | "Para excluir, o site pede confirmação antes de apagar. Confirmo, e o título sai da lista." |

> Exclua só o título que acabou de criar. Assim o catálogo volta a ter os mesmos 14 títulos.

## Plano B

- **Sem internet ou site lento:** apresente pelos slides. Os slides 3 a 8 têm prints de cada requisito (paginação, filtros, inclusão, edição, SonarCloud e testes). A exclusão não tem print: explique que o botão Excluir pede confirmação antes de apagar.
- **Deslogou:** entre de novo com a conta de teste longe do projetor (ou desligue a projeção por um instante).
- **Erro ao salvar:** recarregue a página (F5) e tente de novo; se persistir, siga pelos slides.

## Perguntas prováveis

| Pergunta | Resposta curta |
|----------|----------------|
| Onde fica a paginação? | No servidor: a API recebe `pagina` e `tamanho` e o banco devolve só aquela faixa, com o total para calcular as páginas. |
| Como um usuário não vê os dados do outro? | Row Level Security no Postgres: cada linha tem o dono, e o banco só libera as linhas do usuário logado. A API ainda filtra pelo usuário do token. |
| E se alguém mandar dados inválidos direto na API? | A API valida tudo com zod e responde 400 com a mensagem de cada campo; o banco também tem regras (CHECK) como segunda barreira. |
| O que o SonarCloud analisou? | O código do backend (`backend/src`), a cada envio ao GitHub, junto com a cobertura dos testes. |
| E os "Dependency risks" que aparecem no SonarCloud? | São em ferramentas de teste (jest), que não vão para o site publicado. As dependências de produção têm 0 vulnerabilidades no `npm audit`. |
| Quantos testes? | 131: 75 no backend (Jest + supertest) e 56 no front (Vitest + Testing Library). |
