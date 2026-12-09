const { createClient: realCreateClient } = require('@supabase/supabase-js');

// Colunas explícitas: user_id nunca sai do repositório.
const COLUNAS = 'id,titulo,tipo,genero,ano,avaliacao,situacao,criado_em,atualizado_em';

// Escapa \ primeiro, depois % e _ (curingas do LIKE).
const escapeLike = (s) => s.replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_');

function falha(error) {
  throw new Error(`Falha no acesso aos dados: ${error.message}`); // errorHandler devolve 500 genérico
}

// Filtros compartilhados entre a listagem e a contagem de fallback. O eq em user_id vale além do RLS.
function aplicarFiltros(q, userId, f) {
  q = q.eq('user_id', userId);
  for (const k of ['tipo', 'genero', 'situacao']) if (f[k]) q = q.eq(k, f[k]);
  // shortcut: PostgREST trata * como curinga; vira _ (casa 1 caractere qualquer), upgrade se precisar de * literal.
  if (f.titulo) q = q.ilike('titulo', `%${escapeLike(f.titulo).replaceAll('*', '_')}%`);
  if (f.anoMin) q = q.gte('ano', f.anoMin);
  if (f.anoMax) q = q.lte('ano', f.anoMax);
  return q;
}

function makeSupabaseRepo({ url, anonKey, createClient = realCreateClient }) {
  return function makeRepo(accessToken) {
    const client = createClient(url, anonKey, {
      global: { headers: { Authorization: `Bearer ${accessToken}` } },
      auth: { persistSession: false },
    });
    const tabela = () => client.from('titulos');
    const porId = (q, userId, id) => q.eq('id', id).eq('user_id', userId);

    return {
      async list(userId, { pagina, tamanho, ordenarPor, ordem, filtros = {} }) {
        const ini = (pagina - 1) * tamanho;
        const { data, error, count } = await aplicarFiltros(
          tabela().select(COLUNAS, { count: 'exact' }),
          userId,
          filtros,
        )
          .order(ordenarPor, { ascending: ordem === 'asc', nullsFirst: false })
          .order('id') // desempate: paginação estável
          .range(ini, ini + tamanho - 1);
        if (error?.code === 'PGRST103') {
          // Página além do fim: PostgREST recusa o range; só precisamos do total.
          const r = await aplicarFiltros(tabela().select('id', { count: 'exact', head: true }), userId, filtros);
          if (r.error) falha(r.error);
          return { dados: [], total: r.count };
        }
        if (error) falha(error);
        return { dados: data, total: count };
      },
      async get(userId, id) {
        const { data, error } = await porId(tabela().select(COLUNAS), userId, id).maybeSingle();
        if (error) falha(error);
        return data;
      },
      async create(userId, input) {
        const { data, error } = await tabela()
          .insert({ ...input, user_id: userId })
          .select(COLUNAS)
          .single();
        if (error) falha(error);
        return data;
      },
      async update(userId, id, input) {
        const { data, error } = await porId(tabela().update(input), userId, id).select(COLUNAS).maybeSingle();
        if (error) falha(error);
        return data;
      },
      async remove(userId, id) {
        const { data, error } = await porId(tabela().delete(), userId, id).select('id');
        if (error) falha(error);
        return data.length > 0;
      },
    };
  };
}

module.exports = { makeSupabaseRepo, escapeLike };
