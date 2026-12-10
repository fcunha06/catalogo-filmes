const request = require('supertest');
const express = require('express');
const { requireAuth } = require('../src/auth/requireAuth');

const build = (verifyToken) => {
  const app = express();
  app.get('/x', requireAuth(verifyToken), (req, res) => res.json({ user: req.user }));
  return app;
};
const NAO_AUTENTICADO = { erro: 'Não autenticado' };

test('sem header Authorization → 401 { erro: "Não autenticado" }', async () => {
  const verify = jest.fn();
  const res = await request(build(verify)).get('/x');
  expect(res.status).toBe(401);
  expect(res.body).toEqual(NAO_AUTENTICADO);
  expect(verify).not.toHaveBeenCalled();
});

test('header "Basic abc" → 401', async () => {
  const verify = jest.fn();
  const res = await request(build(verify)).get('/x').set('Authorization', 'Basic abc');
  expect(res.status).toBe(401);
  expect(res.body).toEqual(NAO_AUTENTICADO);
  expect(verify).not.toHaveBeenCalled();
});

test('"Bearer " com token vazio → 401 sem chamar verifyToken', async () => {
  const verify = jest.fn();
  const res = await request(build(verify)).get('/x').set('Authorization', 'Bearer ');
  expect(res.status).toBe(401);
  expect(res.body).toEqual(NAO_AUTENTICADO);
  expect(verify).not.toHaveBeenCalled();
});

test('verifyToken retorna null → 401', async () => {
  const res = await request(build(async () => null)).get('/x').set('Authorization', 'Bearer tok');
  expect(res.status).toBe(401);
  expect(res.body).toEqual(NAO_AUTENTICADO);
});

test('verifyToken lança → 401 (não 500)', async () => {
  const verify = async () => { throw new Error('boom'); };
  const res = await request(build(verify)).get('/x').set('Authorization', 'Bearer tok');
  expect(res.status).toBe(401);
  expect(res.body).toEqual(NAO_AUTENTICADO);
});

test('token válido → next() com req.user { id:"u1", accessToken:"tok" }', async () => {
  const verify = jest.fn(async () => ({ id: 'u1' }));
  const res = await request(build(verify)).get('/x').set('Authorization', 'Bearer tok');
  expect(res.status).toBe(200);
  expect(res.body.user).toEqual({ id: 'u1', accessToken: 'tok' });
  expect(verify).toHaveBeenCalledWith('tok');
});

test('esquema "bearer" em minúsculas é aceito (RFC 6750)', async () => {
  const res = await request(build(async () => ({ id: 'u1' }))).get('/x').set('Authorization', 'bearer tok');
  expect(res.status).toBe(200);
  expect(res.body.user).toEqual({ id: 'u1', accessToken: 'tok' });
});
