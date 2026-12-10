# Roteiro de gravação – Catálogo de Filmes e Séries | Felipe Ferreira

**Duração total:** cerca de 3min40s (limite: 3 a 4 minutos)
**Slides:** `docs/apresentacao/catalogo.pptx` (9 slides; as falas abaixo também estão nas anotações de cada slide)

## Antes de gravar

- [ ] Fazer login no site com a **conta de teste**: https://catalogo-filmes-eta-one.vercel.app
- [ ] Ter **cerca de 14 títulos** cadastrados (para aparecerem 3 páginas com 5 por página).
- [ ] Deixar abertas, nesta ordem, as abas: **site**, **SonarCloud** (https://sonarcloud.io/project/overview?id=fcunha06_catalogo-filmes), **GitHub Actions** (https://github.com/fcunha06/catalogo-filmes/actions) e os **slides** em modo apresentação.
- [ ] Ter uma **segunda conta de teste** (outro usuário) pronta numa janela anônima, se for mostrar a cena de segurança.
- [ ] Fechar notificações (Windows: modo "Não incomodar"), e-mail e mensageiros.
- [ ] Zoom do navegador entre **100% e 110%**.
- [ ] Testar o microfone: gravar 5 segundos e ouvir.
- [ ] Nunca mostrar senha, `.env` ou chaves na tela.

## Cenas

| # | Tempo | O que mostrar na tela | Fala |
|---|-------|------------------------|------|
| 1 | 0:00–0:15 | Slide 1 (capa) | "Olá, eu sou o Felipe Ferreira. Este é o Catálogo de Filmes e Séries, um site para cadastrar e acompanhar o que você assiste. Vou mostrar como ele atende aos requisitos DBE2, BD2 e QSS." |
| 2 | 0:15–0:35 | Slide 2 (arquitetura) | "O front é React com Vite, publicado na Vercel. Ele chama uma API em Node.js com Express, que também roda na Vercel. Os dados ficam no Supabase, com Postgres e login. Cada usuário só vê os próprios títulos." |
| 3 | 0:35–1:35 | **Site ao vivo – DBE2** (ver passos abaixo) | Falas nos passos abaixo. |
| 4 | 1:35–2:30 | **Site ao vivo – BD2** (ver passos abaixo) | Falas nos passos abaixo. |
| 5 | 2:30–3:00 | Aba do **SonarCloud**, depois slide 7 | "Agora o requisito QSS. O SonarCloud analisa o backend a cada envio de código. O Quality Gate passou, com nota A em segurança, confiabilidade e manutenibilidade. São zero vulnerabilidades, zero bugs e 97,4% de cobertura de testes." |
| 6 | 3:00–3:25 | Slide 8; opcional: janela anônima com a outra conta | "Sobre segurança: o banco usa Row Level Security. Veja, com outra conta, a lista vem vazia: ela não enxerga os meus títulos. Sem login, a API responde 401. E são 131 testes automatizados rodando no GitHub Actions." |
| 7 | 3:25–3:40 | Slide 9 (conclusão) | "Resumindo: DBE2, BD2 e QSS atendidos. Os links do site, do código no GitHub e do relatório do SonarCloud estão aqui. Obrigado!" |

### Cena 3 – DBE2 ao vivo (0:35–1:35)

| Tempo | O que fazer na tela | Fala |
|-------|---------------------|------|
| 0:35–0:45 | Mostrar a lista. Em "Por página", trocar para **5**. | "Primeiro, o DBE2. Esta é a consulta. Posso escolher quantos títulos aparecem por página: 5, 10, 20 ou 50." |
| 0:45–0:55 | Clicar em **Próxima** até "Página 2 de 3", depois em **Anterior**. | "Aqui embaixo eu navego entre as páginas. A paginação é feita no servidor." |
| 0:55–1:10 | Filtrar: Tipo **Filme**, Situação **Assistido**; depois escolher um Gênero e digitar um ano em "Ano de". | "Agora os filtros: por tipo, situação, gênero e faixa de ano. A lista atualiza na hora." |
| 1:10–1:20 | Clicar no cabeçalho **Avaliação** (duas vezes, para inverter a ordem). | "Para ordenar, basta clicar na coluna. Um clique ordena de um jeito, outro clique inverte." |
| 1:20–1:27 | Apontar para a **barra de endereço**; apertar F5. | "Repare que filtros, página e ordem ficam na URL. Se eu recarregar, tudo continua igual." |
| 1:27–1:35 | Clicar em **Limpar filtros**. Digitar Ano de **2010** e Ano até **2000**. | "E se eu pedir um ano mínimo maior que o máximo, o site explica o erro em vez de quebrar." |

### Cena 4 – BD2 ao vivo (1:35–2:30)

| Tempo | O que fazer na tela | Fala |
|-------|---------------------|------|
| 1:35–1:40 | Clicar em **Limpar filtros**. | "Agora o BD2: incluir, alterar e excluir." |
| 1:40–1:55 | Clicar em **Novo título**. Preencher: título "Matrix", tipo Filme, gênero Ficção científica, ano 1999, avaliação 5, situação Assistido. Clicar em **Salvar**. | "Para incluir, clico em Novo título, preencho os dados e salvo. O título novo aparece no topo da lista." |
| 1:55–2:10 | No título novo, clicar em **Editar**. Mudar a avaliação para **4** e a situação para **Assistindo**. Clicar em **Salvar**. | "Para alterar, clico em Editar. O formulário já vem preenchido. Mudo a avaliação e a situação, e salvo." |
| 2:10–2:30 | No mesmo título, clicar em **Excluir**. Na confirmação, clicar em **OK**. Mostrar que ele sumiu da lista. | "E para excluir, clico em Excluir. O site pede confirmação antes de apagar. Confirmo, e o título sai da lista." |

> **Importante:** esta é a **única** parte do vídeo que mostra a exclusão (os slides não têm print dela). Faça você mesmo, no seu navegador, e exclua só o título que acabou de criar.

## Dicas de gravação

- Grave **uma tomada por cena**. Errou? Pare, respire e regrave só aquela cena; depois é só cortar e juntar.
- Fale devagar. Se passar de 4 minutos, encurte as falas da cena 2 e da cena 6.
- Mova o mouse com calma e pare o cursor sobre o que está explicando.
- **Ferramentas sugeridas:**
  - **OBS Studio** (gratuito): grava tela e microfone, bom para várias cenas.
  - **Win + Alt + R** (Xbox Game Bar, já vem no Windows): grava a janela ativa.
  - **Clipchamp** (já vem no Windows 11): para cortar e juntar as cenas no final.
- Exporte em **1080p, MP4**.
