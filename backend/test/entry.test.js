const request = require('supertest');
const { buildApp } = require('../../api/index.js');

const env = { SUPABASE_URL: 'http://x', SUPABASE_ANON_KEY: 'k', CORS_ORIGIN: 'http://y' };

test.each(['SUPABASE_URL', 'SUPABASE_ANON_KEY', 'CORS_ORIGIN'])('sem %s → erro nomeando a variável', (nome) => {
  const { [nome]: _omitida, ...resto } = env;
  expect(() => buildApp(resto)).toThrow(`Configuração ausente: ${nome}`);
});

test('buildApp({}) lista a primeira faltante e não vaza valores', () => {
  expect(() => buildApp({})).toThrow(new Error('Configuração ausente: SUPABASE_URL'));
});

test('app montado responde /api/health', async () => {
  const res = await request(buildApp(env, async () => {})).get('/api/health');
  expect(res.status).toBe(200);
  expect(res.body).toEqual({ status: 'ok' });
});

test('healthCheck que falha → 503', async () => {
  const res = await request(
    buildApp(env, async () => { throw new Error('boom'); }),
  ).get('/api/health');
  expect(res.status).toBe(503);
});

test('rota protegida sem token → 401', async () => {
  const res = await request(buildApp(env, async () => {})).get('/api/titulos');
  expect(res.status).toBe(401);
});
