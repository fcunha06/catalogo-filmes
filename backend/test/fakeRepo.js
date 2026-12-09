const { randomUUID } = require('crypto');

// Repositório em memória com o mesmo contrato do repositório Supabase; filtra sempre por userId.
function fakeRepo() {
  const linhas = []; // { userId, titulo: Titulo }
  const repo = {
    async list(userId, { pagina, tamanho, ordenarPor, ordem, filtros = {} }) {
      let itens = linhas.filter((l) => l.userId === userId).map((l) => l.titulo);
      for (const k of ['tipo', 'genero', 'situacao']) if (filtros[k]) itens = itens.filter((t) => t[k] === filtros[k]);
      if (filtros.titulo) itens = itens.filter((t) => t.titulo.toLowerCase().includes(filtros.titulo.toLowerCase()));
      if (filtros.anoMin) itens = itens.filter((t) => t.ano >= filtros.anoMin);
      if (filtros.anoMax) itens = itens.filter((t) => t.ano <= filtros.anoMax);
      const dir = ordem === 'asc' ? 1 : -1;
      itens.sort((a, b) => (a[ordenarPor] > b[ordenarPor] ? dir : a[ordenarPor] < b[ordenarPor] ? -dir : 0));
      const ini = (pagina - 1) * tamanho;
      return { dados: itens.slice(ini, ini + tamanho), total: itens.length };
    },
    async get(userId, id) {
      return linhas.find((l) => l.userId === userId && l.titulo.id === id)?.titulo ?? null;
    },
    async create(userId, input) {
      const agora = new Date().toISOString();
      const titulo = { id: randomUUID(), ...input, criado_em: agora, atualizado_em: agora };
      linhas.push({ userId, titulo });
      return titulo;
    },
    async update(userId, id, input) {
      const l = linhas.find((x) => x.userId === userId && x.titulo.id === id);
      if (!l) return null;
      l.titulo = { ...l.titulo, ...input, atualizado_em: new Date().toISOString() };
      return l.titulo;
    },
    async remove(userId, id) {
      const i = linhas.findIndex((l) => l.userId === userId && l.titulo.id === id);
      if (i < 0) return false;
      linhas.splice(i, 1);
      return true;
    },
  };
  return repo;
}

module.exports = { fakeRepo };
