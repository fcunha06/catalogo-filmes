const request = require('supertest');
const express = require('express');
const { createApp } = require('../src/app');
const { errorHandler } = require('../src/errors');

const build = (over = {}) =>
  createApp({
    makeRepo: () => ({}),
    verifyToken: async () => null,
    corsOrigin: 'http://localhost:5173',
    healthCheck: async () => {},
    ...over,
  });

test('GET /api/health → 200 { status: "ok" }', async () => {
  const res = await request(build()).get('/api/health');
  expect(res.status).toBe(200);
  expect(res.body).toEqual({ status: 'ok' });
});

test('health com healthCheck que lança → 503 { erro: "Indisponível" }', async () => {
  const res = await request(build({ healthCheck: async () => { throw new Error('db'); } })).get('/api/health');
  expect(res.status).toBe(503);
  expect(res.body).toEqual({ erro: 'Indisponível' });
});

test('rota desconhecida → 404 { erro: "Não encontrado" }', async () => {
  const res = await request(build()).get('/api/nada');
  expect(res.status).toBe(404);
  expect(res.body).toEqual({ erro: 'Não encontrado' });
});

test('corpo JSON > 100kb → 413 { erro: "Corpo muito grande" }', async () => {
  const res = await request(build()).post('/api/health').send({ x: 'a'.repeat(101 * 1024) });
  expect(res.status).toBe(413);
  expect(res.body).toEqual({ erro: 'Corpo muito grande' });
});

test('JSON malformado → 400 { erro: "JSON inválido" }', async () => {
  const res = await request(build()).post('/api/health').set('Content-Type', 'application/json').send('{"a":');
  expect(res.status).toBe(400);
  expect(res.body).toEqual({ erro: 'JSON inválido' });
});

test('resposta tem header x-content-type-options: nosniff (helmet)', async () => {
  const res = await request(build()).get('/api/health');
  expect(res.headers['x-content-type-options']).toBe('nosniff');
});

test('erro inesperado → 500 { erro: "Erro interno" } sem stack no corpo', async () => {
  const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
  const app = express();
  app.get('/boom', () => { throw new Error('segredo interno'); });
  app.use(errorHandler);
  const res = await request(app).get('/boom');
  expect(res.status).toBe(500);
  expect(res.body).toEqual({ erro: 'Erro interno' });
  expect(JSON.stringify(res.body)).not.toMatch(/segredo|stack|at /);
  expect(spy).toHaveBeenCalledWith('segredo interno');
  spy.mockRestore();
});
