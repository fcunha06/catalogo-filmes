import { supabase } from './supabaseClient';

export class ApiError extends Error {
  constructor(status, mensagem, campos = []) {
    super(mensagem);
    this.name = 'ApiError';
    this.status = status;
    this.mensagem = mensagem;
    this.campos = campos;
  }
}

async function requisitar(caminho, { metodo = 'GET', corpo } = {}) {
  const { data } = await supabase.auth.getSession();
  const token = data?.session?.access_token;
  if (!token) throw new ApiError(401, 'Sessão expirada. Entre novamente.');
  const headers = { Authorization: `Bearer ${token}` };
  const init = { method: metodo, headers };
  if (corpo !== undefined) {
    headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(corpo);
  }
  let resp;
  try {
    resp = await fetch(caminho, init);
  } catch {
    throw new ApiError(0, 'Falha de conexão');
  }
  if (resp.status === 204) return undefined;
  const json = await resp.json().catch(() => ({}));
  if (!resp.ok) throw new ApiError(resp.status, json?.erro || 'Erro inesperado', json?.campos || []);
  return json;
}

export function listarTitulos(params = {}) {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== '' && v != null) qs.set(k, v);
  const s = qs.toString();
  return requisitar(`/api/titulos${s ? `?${s}` : ''}`);
}
export const obterTitulo = (id) => requisitar(`/api/titulos/${encodeURIComponent(id)}`);
export const criarTitulo = (dados) => requisitar('/api/titulos', { metodo: 'POST', corpo: dados });
export const atualizarTitulo = (id, dados) => requisitar(`/api/titulos/${encodeURIComponent(id)}`, { metodo: 'PUT', corpo: dados });
export const excluirTitulo = (id) => requisitar(`/api/titulos/${encodeURIComponent(id)}`, { metodo: 'DELETE' });
