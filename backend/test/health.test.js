const { makeHealthCheck } = require('../src/health');

const fake = (resultado) => () => ({
  from: () => ({ select: () => ({ limit: async () => resultado() }) }),
});
const check = (resultado) => makeHealthCheck({ url: 'u', anonKey: 'k', createClient: fake(resultado) });

test('permissão negada (42501) → banco respondeu, saudável', async () => {
  await expect(check(() => ({ error: { code: '42501' } }))()).resolves.toBeUndefined();
});

test('sem erro → saudável', async () => {
  await expect(check(() => ({ error: null }))()).resolves.toBeUndefined();
});

test('outro erro do PostgREST → rejeita', async () => {
  await expect(check(() => ({ error: { code: 'PGRST301' } }))()).rejects.toEqual({ code: 'PGRST301' });
});

test('erro de rede (exceção) → rejeita', async () => {
  await expect(check(() => { throw new Error('rede'); })()).rejects.toThrow('rede');
});
