const { makeSupabaseRepo, escapeLike } = require('../src/repository/supabaseRepo');

// Cliente falso encadeável: grava as chamadas e devolve, ao ser aguardado, o próximo resultado configurado.
function fakeClient(resultados) {
  const filas = [...resultados];
  const consultas = [];
  const client = {
    consultas,
    from(tabela) {
      const calls = [['from', tabela]];
      consultas.push(calls);
      const q = new Proxy(
        {},
        {
          get(_, nome) {
            if (nome === 'then') {
              const r = filas.shift() ?? { data: null, error: null };
              return (res, rej) => Promise.resolve(r).then(res, rej);
            }
            return (...args) => (calls.push([nome, ...args]), q);
          },
        },
      );
      return q;
    },
  };
  return client;
}

const USER = 'u1';
const setup = (resultados, headers) => {
  const client = fakeClient(resultados);
  const args = [];
  const createClient = (...a) => (args.push(a), client);
  const repo = makeSupabaseRepo({ url: 'http://x', anonKey: 'anon', createClient })('tok');
  return { client, repo, args };
};
const chamadas = (client, i, nome) => client.consultas[i].filter((c) => c[0] === nome);
const LIST = { pagina: 1, tamanho: 10, ordenarPor: 'criado_em', ordem: 'desc', filtros: {} };

test('cria cliente com anon key e JWT do usuário, sem persistir sessão', async () => {
  const { args } = setup([]);
  expect(args[0]).toEqual([
    'http://x',
    'anon',
    { global: { headers: { Authorization: 'Bearer tok' } }, auth: { persistSession: false } },
  ]);
});

test('list com pagina 2 tamanho 10 → range(10, 19), select com count exact', async () => {
  const { client, repo } = setup([{ data: [], error: null, count: 0 }]);
  await repo.list(USER, { ...LIST, pagina: 2 });
  expect(chamadas(client, 0, 'range')).toEqual([['range', 10, 19]]);
  expect(chamadas(client, 0, 'select')[0][2]).toEqual({ count: 'exact' });
});

test('list sempre chama eq("user_id", userId)', async () => {
  const { client, repo } = setup([{ data: [], error: null, count: 0 }]);
  await repo.list(USER, LIST);
  expect(chamadas(client, 0, 'eq')).toContainEqual(['eq', 'user_id', USER]);
});

test('filtros: titulo → ilike; anoMin → gte; anoMax → lte; tipo/genero/situacao → eq', async () => {
  const { client, repo } = setup([{ data: [], error: null, count: 0 }]);
  await repo.list(USER, {
    ...LIST,
    filtros: { titulo: 'duna', anoMin: 2000, anoMax: 2020, tipo: 'filme', genero: 'drama', situacao: 'assistido' },
  });
  expect(chamadas(client, 0, 'ilike')).toEqual([['ilike', 'titulo', '%duna%']]);
  expect(chamadas(client, 0, 'gte')).toEqual([['gte', 'ano', 2000]]);
  expect(chamadas(client, 0, 'lte')).toEqual([['lte', 'ano', 2020]]);
  const eqs = chamadas(client, 0, 'eq');
  expect(eqs).toEqual(
    expect.arrayContaining([['eq', 'tipo', 'filme'], ['eq', 'genero', 'drama'], ['eq', 'situacao', 'assistido']]),
  );
});

test('filtro titulo escapa curingas do LIKE', async () => {
  const { client, repo } = setup([{ data: [], error: null, count: 0 }]);
  await repo.list(USER, { ...LIST, filtros: { titulo: '50%' } });
  expect(chamadas(client, 0, 'ilike')).toEqual([['ilike', 'titulo', '%50\\%%']]);
});

test('filtro titulo: * vira _ e vírgula passa intacta', async () => {
  const { client, repo } = setup([{ data: [], error: null, count: 0 }, { data: [], error: null, count: 0 }]);
  await repo.list(USER, { ...LIST, filtros: { titulo: 'a*b' } });
  await repo.list(USER, { ...LIST, filtros: { titulo: 'a,b' } });
  expect(chamadas(client, 0, 'ilike')).toEqual([['ilike', 'titulo', '%a_b%']]);
  expect(chamadas(client, 1, 'ilike')).toEqual([['ilike', 'titulo', '%a,b%']]);
});

test('escapeLike("50%_off\\") → "50\\%\\_off\\\\"', () => {
  expect(escapeLike('50%_off\\')).toBe('50\\%\\_off\\\\');
});

test('ordenarPor avaliacao asc → order("avaliacao", { ascending: true, nullsFirst: false })', async () => {
  const { client, repo } = setup([{ data: [], error: null, count: 0 }]);
  await repo.list(USER, { ...LIST, ordenarPor: 'avaliacao', ordem: 'asc' });
  expect(chamadas(client, 0, 'order')[0]).toEqual(['order', 'avaliacao', { ascending: true, nullsFirst: false }]);
});

test('list seleciona colunas explícitas sem user_id e devolve { dados, total: count }', async () => {
  const linha = { id: 'a', titulo: 'Duna' };
  const { client, repo } = setup([{ data: [linha], error: null, count: 7 }]);
  expect(await repo.list(USER, LIST)).toEqual({ dados: [linha], total: 7 });
  expect(chamadas(client, 0, 'select')[0][1]).not.toMatch(/user_id|\*/);
});

test('list com página além do fim (PGRST103) → { dados: [], total } via contagem', async () => {
  const { client, repo } = setup([
    { data: null, error: { code: 'PGRST103', message: 'Requested range not satisfiable' }, count: null },
    { data: null, error: null, count: 3 },
  ]);
  const r = await repo.list(USER, { ...LIST, pagina: 9, filtros: { tipo: 'filme' } });
  expect(r).toEqual({ dados: [], total: 3 });
  expect(chamadas(client, 1, 'select')[0].slice(1)).toEqual(['id', { count: 'exact', head: true }]);
  expect(chamadas(client, 1, 'eq')).toEqual(
    expect.arrayContaining([['eq', 'user_id', USER], ['eq', 'tipo', 'filme']]),
  );
});

test('list com outro erro → lança Error', async () => {
  const { repo } = setup([{ data: null, error: { code: 'XX', message: 'boom' }, count: null }]);
  await expect(repo.list(USER, LIST)).rejects.toThrow(Error);
});

test('get inexistente → null; filtra por id e user_id', async () => {
  const { client, repo } = setup([{ data: null, error: null }]);
  expect(await repo.get(USER, 'i1')).toBeNull();
  expect(chamadas(client, 0, 'eq')).toEqual([['eq', 'id', 'i1'], ['eq', 'user_id', USER]]);
  expect(chamadas(client, 0, 'maybeSingle')).toHaveLength(1);
});

test('get existente devolve a linha', async () => {
  const { repo } = setup([{ data: { id: 'i1' }, error: null }]);
  expect(await repo.get(USER, 'i1')).toEqual({ id: 'i1' });
});

test('update inexistente → null; filtra por id e user_id', async () => {
  const { client, repo } = setup([{ data: null, error: null }]);
  expect(await repo.update(USER, 'i1', { titulo: 'x' })).toBeNull();
  expect(chamadas(client, 0, 'update')).toEqual([['update', { titulo: 'x' }]]);
  expect(chamadas(client, 0, 'eq')).toEqual([['eq', 'id', 'i1'], ['eq', 'user_id', USER]]);
});

test('remove sem linha afetada → false; com linha → true', async () => {
  const a = setup([{ data: [], error: null }]);
  expect(await a.repo.remove(USER, 'i1')).toBe(false);
  expect(chamadas(a.client, 0, 'eq')).toEqual([['eq', 'id', 'i1'], ['eq', 'user_id', USER]]);
  const b = setup([{ data: [{ id: 'i1' }], error: null }]);
  expect(await b.repo.remove(USER, 'i1')).toBe(true);
});

test('create envia user_id e os campos; devolve a linha', async () => {
  const input = { titulo: 'Duna', tipo: 'filme', genero: 'drama', ano: 2021, avaliacao: 5, situacao: 'assistido' };
  const { client, repo } = setup([{ data: { id: 'n1', ...input }, error: null }]);
  expect(await repo.create(USER, input)).toEqual({ id: 'n1', ...input });
  expect(chamadas(client, 0, 'insert')).toEqual([['insert', { ...input, user_id: USER }]]);
  expect(chamadas(client, 0, 'select')[0][1]).not.toMatch(/user_id/);
});

test('erro do supabase em create/get/update/remove → lança Error', async () => {
  const erro = { data: null, error: { message: 'boom' } };
  const { repo } = setup([erro, erro, erro, erro]);
  await expect(repo.create(USER, {})).rejects.toThrow(Error);
  await expect(repo.get(USER, 'i')).rejects.toThrow(Error);
  await expect(repo.update(USER, 'i', {})).rejects.toThrow(Error);
  await expect(repo.remove(USER, 'i')).rejects.toThrow(Error);
});
