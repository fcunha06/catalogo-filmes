const { createClient } = require('@supabase/supabase-js');
const { createApp } = require('../backend/src/app');
const { makeSupabaseRepo } = require('../backend/src/repository/supabaseRepo');
const { makeVerifyToken } = require('../backend/src/auth/supabaseAuth');

const OBRIGATORIAS = ['SUPABASE_URL', 'SUPABASE_ANON_KEY', 'CORS_ORIGIN'];

// select leve com a anon key: RLS devolve vazio, mas acorda o banco.
const healthPadrao = (url, anonKey) => async () => {
  const { error } = await createClient(url, anonKey).from('titulos').select('id').limit(1);
  if (error) throw error;
};

function buildApp(env = process.env, healthCheck) {
  for (const nome of OBRIGATORIAS) {
    if (!env[nome]) throw new Error(`Configuração ausente: ${nome}`);
  }
  const url = env.SUPABASE_URL;
  const anonKey = env.SUPABASE_ANON_KEY;
  return createApp({
    makeRepo: makeSupabaseRepo({ url, anonKey }),
    verifyToken: makeVerifyToken({ url, anonKey }),
    corsOrigin: env.CORS_ORIGIN,
    healthCheck: healthCheck || healthPadrao(url, anonKey),
  });
}

let app; // criado na 1ª requisição (cold start)
module.exports = (req, res) => (app ??= buildApp())(req, res);
module.exports.buildApp = buildApp;
