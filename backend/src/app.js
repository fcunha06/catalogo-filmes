const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const { requireAuth } = require('./auth/requireAuth');
const { titulosRouter } = require('./routes/titulos');
const { notFoundHandler, errorHandler } = require('./errors');

function createApp({ makeRepo, verifyToken, corsOrigin, healthCheck }) {
  const app = express();
  app.use(helmet());
  app.use(cors({ origin: corsOrigin }));
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', async (req, res) => {
    try {
      await healthCheck();
      res.json({ status: 'ok' });
    } catch {
      res.status(503).json({ erro: 'Indisponível' });
    }
  });

  app.use('/api/titulos', requireAuth(verifyToken), titulosRouter(makeRepo));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
