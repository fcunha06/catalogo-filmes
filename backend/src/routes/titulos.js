const express = require('express');
const { z } = require('zod');
const { parseListQuery } = require('../validation/dominio');
const { parseTituloInput } = require('../validation/titulo');

const NAO_ENCONTRADO = { erro: 'Não encontrado' };
const invalido = (res, campos) => res.status(400).json({ erro: 'Dados inválidos', campos });
const idValido = (id) => z.string().uuid().safeParse(id).success;

// Express 5 encaminha rejeições de handlers async ao errorHandler.
function titulosRouter(makeRepo) {
  const router = express.Router();
  // O repositório é criado por requisição, com o token do usuário (RLS no banco).
  router.use((req, res, next) => {
    req.repo = makeRepo(req.user.accessToken);
    next();
  });

  router.get('/', async (req, res) => {
    const q = parseListQuery(req.query);
    if (!q.ok) return invalido(res, q.campos);
    const { dados, total } = await req.repo.list(req.user.id, q.value);
    const { pagina, tamanho } = q.value;
    res.json({ dados, pagina, tamanho, total, totalPaginas: Math.max(1, Math.ceil(total / tamanho)) });
  });

  router.post('/', async (req, res) => {
    const p = parseTituloInput(req.body);
    if (!p.ok) return invalido(res, p.campos);
    res.status(201).json(await req.repo.create(req.user.id, p.value));
  });

  router.param('id', (req, res, next, id) => (idValido(id) ? next() : res.status(404).json(NAO_ENCONTRADO)));

  router.get('/:id', async (req, res) => {
    const t = await req.repo.get(req.user.id, req.params.id);
    if (!t) return res.status(404).json(NAO_ENCONTRADO);
    res.json(t);
  });

  router.put('/:id', async (req, res) => {
    const p = parseTituloInput(req.body);
    if (!p.ok) return invalido(res, p.campos);
    const t = await req.repo.update(req.user.id, req.params.id, p.value);
    if (!t) return res.status(404).json(NAO_ENCONTRADO);
    res.json(t);
  });

  router.delete('/:id', async (req, res) => {
    if (!(await req.repo.remove(req.user.id, req.params.id))) return res.status(404).json(NAO_ENCONTRADO);
    res.status(204).end();
  });

  return router;
}

module.exports = { titulosRouter };
