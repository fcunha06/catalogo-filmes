const request = require('supertest');
const { createApp } = require('../src/app');
const { fakeRepo } = require('./fakeRepo');

const TOKENS = { 'tok-a': { id: 'u-a' }, 'tok-b': { id: 'u-b' } };
const verifyToken = async (t) => TOKENS[t] || null;
const A = { Authorization: 'Bearer tok-a' };
const B = { Authorization: 'Bearer tok-b' };
const valido = (over = {}) => ({ titulo: 'Matrix', tipo: 'filme', genero: 'ficcao_cientifica', ano: 1999, avaliacao: 5, situacao: 'assistido', ...over });

function setup(repo = fakeRepo(), makeRepo) {
  const mk = makeRepo || jest.fn(() => repo);
  const app = createApp({ makeRepo: mk, verifyToken, corsOrigin: 'http://localhost:5173', healthCheck: async () => {} });
  return { app, repo, mk };
}
const criar = (app, h, body) => request(app).post('/api/titulos').set(h).send(body);

test('GET /api/titulos sem token → 401', async () => {
  const { app } = setup();
  const res = await request(app).get('/api/titulos');
  expect(res.status).toBe(401);
  expect(res.body).toEqual({ erro: 'Não autenticado' });
});

test('lista só títulos do usuário A; resposta { dados, pagina:1, tamanho:10, total, totalPaginas }', async () => {
  const { app } = setup();
  await criar(app, A, valido({ titulo: 'A1' }));
  await criar(app, B, valido({ titulo: 'B1' }));
  const res = await request(app).get('/api/titulos').set(A);
  expect(res.status).toBe(200);
  expect(res.body).toMatchObject({ pagina: 1, tamanho: 10, total: 1, totalPaginas: 1 });
  expect(res.body.dados.map((t) => t.titulo)).toEqual(['A1']);
});

test('tamanho=2 com 5 títulos → totalPaginas 3; pagina=9 → 200 dados [] total 5', async () => {
  const { app } = setup();
  for (let i = 0; i < 5; i++) await criar(app, A, valido({ titulo: `T${i}` }));
  const r1 = await request(app).get('/api/titulos?tamanho=2').set(A);
  expect(r1.body).toMatchObject({ total: 5, totalPaginas: 3, tamanho: 2 });
  expect(r1.body.dados).toHaveLength(2);
  const r2 = await request(app).get('/api/titulos?tamanho=2&pagina=9').set(A);
  expect(r2.status).toBe(200);
  expect(r2.body).toMatchObject({ dados: [], total: 5, pagina: 9 });
});

test('lista vazia → totalPaginas 1', async () => {
  const { app } = setup();
  const res = await request(app).get('/api/titulos').set(A);
  expect(res.body).toMatchObject({ dados: [], total: 0, totalPaginas: 1 });
});

test('ordenação e filtro chegam ao repositório', async () => {
  const { app } = setup();
  await criar(app, A, valido({ titulo: 'B', ano: 2000 }));
  await criar(app, A, valido({ titulo: 'A', ano: 2010, tipo: 'serie' }));
  const res = await request(app).get('/api/titulos?ordenarPor=titulo&ordem=asc').set(A);
  expect(res.body.dados.map((t) => t.titulo)).toEqual(['A', 'B']);
  const f = await request(app).get('/api/titulos?tipo=serie').set(A);
  expect(f.body.dados.map((t) => t.titulo)).toEqual(['A']);
});

test('query inválida → 400 { erro:"Dados inválidos", campos:[...] }', async () => {
  const { app } = setup();
  const res = await request(app).get('/api/titulos?tamanho=999').set(A);
  expect(res.status).toBe(400);
  expect(res.body.erro).toBe('Dados inválidos');
  expect(res.body.campos[0]).toMatchObject({ campo: 'tamanho' });
});

test('POST válido → 201 com id; POST inválido → 400 com campos', async () => {
  const { app } = setup();
  const ok = await criar(app, A, valido());
  expect(ok.status).toBe(201);
  expect(ok.body.id).toEqual(expect.any(String));
  expect(ok.body).not.toHaveProperty('user_id');
  const ruim = await criar(app, A, valido({ titulo: '' }));
  expect(ruim.status).toBe(400);
  expect(ruim.body.erro).toBe('Dados inválidos');
  expect(ruim.body.campos[0].campo).toBe('titulo');
});

test('POST com user_id:"u-b" pelo usuário A → título pertence a A', async () => {
  const repo = fakeRepo();
  const create = jest.spyOn(repo, 'create');
  const { app } = setup(repo);
  const res = await criar(app, A, { ...valido(), user_id: 'u-b', id: 'x' });
  expect(res.status).toBe(201);
  expect(res.body.id).not.toBe('x');
  expect(create).toHaveBeenCalledWith('u-a', expect.not.objectContaining({ user_id: expect.anything() }));
  expect((await request(app).get('/api/titulos').set(A)).body.total).toBe(1);
  expect((await request(app).get('/api/titulos').set(B)).body.total).toBe(0);
});

test('GET/PUT/DELETE de título do usuário B pelo A → 404', async () => {
  const { app } = setup();
  const { id } = (await criar(app, B, valido())).body;
  const url = `/api/titulos/${id}`;
  for (const r of [request(app).get(url), request(app).put(url).send(valido()), request(app).delete(url)]) {
    const res = await r.set(A);
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ erro: 'Não encontrado' });
  }
  expect((await request(app).get(url).set(B)).status).toBe(200);
});

test('GET /api/titulos/nao-e-uuid → 404 (repo não é chamado)', async () => {
  const repo = fakeRepo();
  const spies = ['get', 'update', 'remove'].map((m) => jest.spyOn(repo, m));
  const { app } = setup(repo);
  for (const m of ['get', 'put', 'delete']) {
    const res = await request(app)[m]('/api/titulos/nao-e-uuid').set(A).send(valido());
    expect(res.status).toBe(404);
  }
  spies.forEach((spy) => expect(spy).not.toHaveBeenCalled());
});

test('PUT válido → 200 com dados novos; PUT inválido → 400; DELETE → 204 e GET seguinte → 404', async () => {
  const { app } = setup();
  const { id } = (await criar(app, A, valido())).body;
  const url = `/api/titulos/${id}`;
  const put = await request(app).put(url).set(A).send(valido({ titulo: 'Novo', avaliacao: null }));
  expect(put.status).toBe(200);
  expect(put.body).toMatchObject({ id, titulo: 'Novo', avaliacao: null });
  expect((await request(app).put(url).set(A).send({})).status).toBe(400);
  expect((await request(app).delete(url).set(A)).status).toBe(204);
  expect((await request(app).get(url).set(A)).status).toBe(404);
});

test('makeRepo recebe o accessToken do usuário', async () => {
  const { app, mk } = setup();
  await request(app).get('/api/titulos').set(A);
  expect(mk).toHaveBeenCalledWith('tok-a');
});

test('erro do repositório → 500 { erro: "Erro interno" }', async () => {
  const repo = { ...fakeRepo(), list: () => Promise.reject(new Error('boom')) };
  const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
  const { app } = setup(repo);
  const res = await request(app).get('/api/titulos').set(A);
  expect(res.status).toBe(500);
  expect(res.body).toEqual({ erro: 'Erro interno' });
  spy.mockRestore();
});
