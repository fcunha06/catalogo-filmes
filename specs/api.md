# Contrato da API

API REST em JSON (Express 5), servida em `/api/*`. Texto de erro sempre em português, no campo `erro`.
Base local: `http://localhost:3000`. Em produção, mesmo domínio do site.

## Autenticação

Todas as rotas `/api/titulos*` exigem o header:

```
Authorization: Bearer <access_token do Supabase Auth>
```

- O esquema `Bearer` não diferencia maiúsculas; o token não pode ser vazio.
- O token é validado no Supabase antes de qualquer consulta. Sem header, formato errado ou token inválido/expirado:

```
401
{ "erro": "Não autenticado" }
```

- `GET /api/health` é pública.
- Cada usuário só enxerga e altera os próprios títulos (filtro por `user_id` na API e RLS no banco).
  O `user_id` nunca aparece nas respostas.

## Objeto Título

```json
{
  "id": "6f1c1d0e-2c6e-4a53-9a43-7f1d6a2b9c10",
  "titulo": "Duna",
  "tipo": "filme",
  "genero": "ficcao_cientifica",
  "ano": 2021,
  "avaliacao": 5,
  "situacao": "assistido",
  "criado_em": "2026-12-09T14:00:00.000Z",
  "atualizado_em": "2026-12-09T14:00:00.000Z"
}
```

`avaliacao` pode ser `null`.

### Valores permitidos

| Campo | Valores |
|---|---|
| `tipo` | `filme`, `serie` |
| `genero` | `acao`, `animacao`, `aventura`, `comedia`, `documentario`, `drama`, `fantasia`, `ficcao_cientifica`, `romance`, `suspense`, `terror`, `outro` |
| `situacao` | `nao_assistido`, `assistindo`, `assistido` |
| `ano` | inteiro de 1888 até (ano atual + 5) |
| `avaliacao` | inteiro de 1 a 5, ou `null` |

## Rotas

### GET /api/health

Pública. Confirma que o banco respondeu (consulta leve; não lê dados do usuário).

- `200` `{ "status": "ok" }`
- `503` `{ "erro": "Indisponível" }` (banco não respondeu)

### GET /api/titulos

Lista paginada, filtrada e ordenada no servidor (SQL). Parâmetros de query, todos opcionais.
Valor vazio (`?tipo=`) é tratado como ausente; espaços nas pontas são removidos; parâmetros desconhecidos são ignorados.

| Parâmetro | Tipo | Regra | Padrão |
|---|---|---|---|
| `pagina` | inteiro | >= 1 | `1` |
| `tamanho` | inteiro | 1 a 50 | `10` |
| `ordenarPor` | texto | `titulo`, `ano`, `avaliacao`, `criado_em` | `criado_em` |
| `ordem` | texto | `asc`, `desc` | `desc` |
| `titulo` | texto | contém, sem diferenciar maiúsculas | sem filtro |
| `tipo` | texto | `filme`, `serie` | sem filtro |
| `genero` | texto | um dos gêneros da tabela acima | sem filtro |
| `situacao` | texto | `nao_assistido`, `assistindo`, `assistido` | sem filtro |
| `anoMin` | inteiro | 1888 até (ano atual + 5); ano >= `anoMin` | sem filtro |
| `anoMax` | inteiro | 1888 até (ano atual + 5); ano <= `anoMax` | sem filtro |

Detalhes:
- `anoMin` não pode ser maior que `anoMax` (erro 400 no campo `anoMin`).
- No filtro `titulo`, `%` e `_` são literais; `*` casa um caractere qualquer.
- Em `ordenarPor=avaliacao`, títulos sem avaliação ficam por último. Empate desfeito por `id` (paginação estável).
- Página além do fim devolve `dados: []` com o `total` correto.

Exemplo:

```
GET /api/titulos?pagina=1&tamanho=2&tipo=filme&ordenarPor=ano&ordem=asc&titulo=du
```

`200`:

```json
{
  "dados": [
    {
      "id": "6f1c1d0e-2c6e-4a53-9a43-7f1d6a2b9c10",
      "titulo": "Duna",
      "tipo": "filme",
      "genero": "ficcao_cientifica",
      "ano": 2021,
      "avaliacao": 5,
      "situacao": "assistido",
      "criado_em": "2026-12-09T14:00:00.000Z",
      "atualizado_em": "2026-12-09T14:00:00.000Z"
    }
  ],
  "pagina": 1,
  "tamanho": 2,
  "total": 1,
  "totalPaginas": 1
}
```

`totalPaginas` = `max(1, ceil(total / tamanho))`.

Erro `400` (ex.: `?tamanho=100&tipo=livro`):

```json
{
  "erro": "Dados inválidos",
  "campos": [
    { "campo": "tamanho", "mensagem": "Tamanho deve ser um inteiro entre 1 e 50" },
    { "campo": "tipo", "mensagem": "Tipo inválido" }
  ]
}
```

Mensagens por parâmetro: `pagina` "Página deve ser um inteiro maior ou igual a 1"; `ordenarPor` "Ordenação inválida; use: titulo, ano, avaliacao, criado_em"; `ordem` "Ordem deve ser asc ou desc"; `genero` "Gênero inválido"; `situacao` "Situação inválida"; `anoMin`/`anoMax` "Informe um ano inteiro entre 1888 e <ano atual + 5>"; `anoMin` > `anoMax` "Ano mínimo não pode ser maior que o ano máximo".

### POST /api/titulos

Cria um título do usuário autenticado. Corpo JSON (limite de 100 kb):

| Campo | Tipo | Obrigatório | Regra |
|---|---|---|---|
| `titulo` | string | sim | após remover espaços nas pontas: 1 a 200 caracteres |
| `tipo` | string | sim | `filme` ou `serie` |
| `genero` | string | sim | lista de gêneros |
| `ano` | número inteiro (não string) | sim | 1888 até (ano atual + 5) |
| `avaliacao` | inteiro ou `null` | não | 1 a 5; ausente vira `null` |
| `situacao` | string | sim | `nao_assistido`, `assistindo`, `assistido` |

Campos não listados (`id`, `user_id`, `criado_em`, `atualizado_em`, outros) são ignorados: o `id` é gerado e o dono é sempre o usuário do token.

Request:

```json
{ "titulo": "Duna", "tipo": "filme", "genero": "ficcao_cientifica", "ano": 2021, "avaliacao": 5, "situacao": "assistido" }
```

`201`: objeto Título (ver acima).

Erro `400` (ex.: corpo `{ "titulo": "  ", "tipo": "livro", "ano": "2021" }`): um item por campo inválido, com a primeira mensagem de cada campo.

```json
{
  "erro": "Dados inválidos",
  "campos": [
    { "campo": "titulo", "mensagem": "Título é obrigatório" },
    { "campo": "tipo", "mensagem": "Tipo inválido ou ausente" },
    { "campo": "genero", "mensagem": "Gênero inválido ou ausente" },
    { "campo": "ano", "mensagem": "Informe um ano inteiro entre 1888 e 2031" },
    { "campo": "situacao", "mensagem": "Situação inválido(a) ou ausente" }
  ]
}
```

Outras mensagens: `titulo` "Título deve ter no máximo 200 caracteres"; `avaliacao` "Avaliação deve ser um inteiro de 1 a 5". Corpo ausente ou que não seja objeto: `campo` = `corpo`.

### GET /api/titulos/:id

- `200` objeto Título.
- `404` `{ "erro": "Não encontrado" }` se o id não existe, **pertence a outro usuário** ou não é um UUID válido (a existência não é revelada).

### PUT /api/titulos/:id

Substitui os dados do título (não é parcial): corpo e regras idênticos ao POST, todos os campos obrigatórios exceto `avaliacao` (ausente vira `null`). `id`, `user_id` e datas no corpo são ignorados; `atualizado_em` é atualizado pelo banco.

- `200` objeto Título atualizado.
- `400` mesmo formato do POST.
- `404` `{ "erro": "Não encontrado" }` (inexistente, de outro usuário ou id inválido). A validação do id vem antes da do corpo.

### DELETE /api/titulos/:id

- `204` sem corpo.
- `404` `{ "erro": "Não encontrado" }` (inexistente, de outro usuário ou id inválido).

## Erros gerais

| Status | Corpo | Quando |
|---|---|---|
| 400 | `{ "erro": "Dados inválidos", "campos": [...] }` | validação de query ou corpo |
| 400 | `{ "erro": "JSON inválido" }` | corpo que não é JSON válido |
| 401 | `{ "erro": "Não autenticado" }` | token ausente, malformado, inválido ou expirado |
| 404 | `{ "erro": "Não encontrado" }` | recurso inexistente/de outro usuário, id inválido, ou rota desconhecida |
| 413 | `{ "erro": "Corpo muito grande" }` | corpo acima de 100 kb |
| 500 | `{ "erro": "Erro interno" }` | falha inesperada; sem detalhes internos |
| 503 | `{ "erro": "Indisponível" }` | só em `/api/health` |

Ordem de checagem em `/api/titulos*`: autenticação (401) antes de qualquer outra validação.

## Segurança HTTP

`helmet` ativo; CORS restrito à origem configurada em `CORS_ORIGIN`; corpo limitado a 100 kb; a API usa a chave anon do Supabase com o JWT do usuário (nunca service role).
