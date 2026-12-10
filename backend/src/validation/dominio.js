const { z } = require('zod');

const TIPOS = ['filme', 'serie'];
const GENEROS = ['acao', 'animacao', 'aventura', 'comedia', 'documentario', 'drama', 'fantasia', 'ficcao_cientifica', 'romance', 'suspense', 'terror', 'outro'];
const SITUACOES = ['nao_assistido', 'assistindo', 'assistido'];
const ORDENAVEIS = ['titulo', 'ano', 'avaliacao', 'criado_em'];

const ANO_MIN = 1888;
const anoMax = () => new Date().getFullYear() + 5; // calculado a cada chamada

const msgAno = () => `Informe um ano inteiro entre ${ANO_MIN} e ${anoMax()}`;
const inteiro = (min, max, msg) => z.coerce.number({ error: msg }).int({ error: msg }).min(min, { error: msg }).max(max, { error: msg });
const opcao = (valores, msg) => z.enum(valores, { error: msg });

// Converte o resultado do zod em { ok, value } ou { ok: false, campos }.
function resultado(schema, dados) {
  const r = schema.safeParse(dados);
  if (r.success) return { ok: true, value: r.data };
  const vistos = new Set();
  const campos = [];
  for (const i of r.error.issues) {
    const campo = String(i.path[0] ?? 'corpo');
    if (vistos.has(campo)) continue;
    vistos.add(campo);
    campos.push({ campo, mensagem: i.message });
  }
  return { ok: false, campos };
}

function parseListQuery(query) {
  const entrada = {};
  for (const [k, v] of Object.entries(query || {})) {
    const s = typeof v === 'string' ? v.trim() : v;
    if (s !== '') entrada[k] = s; // vazio = ausente
  }
  const schema = z
    .object({
      pagina: inteiro(1, Number.MAX_SAFE_INTEGER, 'Página deve ser um inteiro maior ou igual a 1').default(1),
      tamanho: inteiro(1, 50, 'Tamanho deve ser um inteiro entre 1 e 50').default(10),
      ordenarPor: opcao(ORDENAVEIS, `Ordenação inválida; use: ${ORDENAVEIS.join(', ')}`).default('criado_em'),
      ordem: opcao(['asc', 'desc'], 'Ordem deve ser asc ou desc').default('desc'),
      titulo: z.string({ error: 'Título inválido' }).optional(),
      tipo: opcao(TIPOS, 'Tipo inválido').optional(),
      genero: opcao(GENEROS, 'Gênero inválido').optional(),
      situacao: opcao(SITUACOES, 'Situação inválida').optional(),
      anoMin: inteiro(ANO_MIN, anoMax(), msgAno()).optional(),
      anoMax: inteiro(ANO_MIN, anoMax(), msgAno()).optional(),
    })
    .refine((q) => q.anoMin === undefined || q.anoMax === undefined || q.anoMin <= q.anoMax, {
      path: ['anoMin'],
      error: 'Ano mínimo não pode ser maior que o ano máximo',
    });
  const r = resultado(schema, entrada);
  if (!r.ok) return r;
  const { pagina, tamanho, ordenarPor, ordem, ...filtros } = r.value;
  for (const k of Object.keys(filtros)) if (filtros[k] === undefined) delete filtros[k];
  return { ok: true, value: { pagina, tamanho, ordenarPor, ordem, filtros } };
}

module.exports = { TIPOS, GENEROS, SITUACOES, ORDENAVEIS, ANO_MIN, anoMax, msgAno, resultado, parseListQuery };
