function notFoundHandler(req, res) {
  res.status(404).json({ erro: 'Não encontrado' });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err.type === 'entity.too.large') return res.status(413).json({ erro: 'Corpo muito grande' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ erro: 'JSON inválido' });
  console.error(err.message);
  res.status(500).json({ erro: 'Erro interno' });
}

module.exports = { notFoundHandler, errorHandler };
