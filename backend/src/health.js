// Só confirma que o banco respondeu (e o mantém ativo); não lê dados.
const makeHealthCheck = ({ url, anonKey, createClient }) => async () => {
  const { error } = await createClient(url, anonKey).from('titulos').select('id').limit(1);
  // 42501 (permission denied): anon não tem acesso à tabela por desenho, mas o banco respondeu.
  if (error && error.code !== '42501') throw error;
};

module.exports = { makeHealthCheck };
