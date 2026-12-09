import { describe, test, expect, vi, beforeEach } from 'vitest';

vi.mock('./supabaseClient', () => ({
  supabase: { auth: { getSession: vi.fn().mockResolvedValue({ data: { session: { access_token: 'tok123' } } }) } },
}));
import { supabase } from './supabaseClient';
import { listarTitulos, excluirTitulo, criarTitulo, ApiError } from './api';

const resp = (status, corpo) => ({ ok: status < 400, status, json: async () => corpo });

beforeEach(() => { global.fetch = vi.fn(); });

describe('api', () => {
  test('listarTitulos pula params vazios e envia Bearer', async () => {
    fetch.mockResolvedValue(resp(200, { dados: [] }));
    await listarTitulos({ pagina: 2, genero: 'drama', titulo: '', tipo: null, ano: undefined });
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe('/api/titulos?pagina=2&genero=drama');
    expect(init.headers.Authorization).toBe('Bearer tok123');
  });

  test('400 lança ApiError com status e campos', async () => {
    fetch.mockResolvedValue(resp(400, { erro: 'Dados inválidos', campos: [{ campo: 'ano', mensagem: 'x' }] }));
    const e = await criarTitulo({}).catch((x) => x);
    expect(e).toBeInstanceOf(ApiError);
    expect(e.status).toBe(400);
    expect(e.campos).toEqual([{ campo: 'ano', mensagem: 'x' }]);
  });

  test('POST envia JSON com Content-Type', async () => {
    fetch.mockResolvedValue(resp(201, { id: '1' }));
    await criarTitulo({ titulo: 'A' });
    const [, init] = fetch.mock.calls[0];
    expect(init.method).toBe('POST');
    expect(init.headers['Content-Type']).toBe('application/json');
    expect(init.body).toBe('{"titulo":"A"}');
  });

  test('excluirTitulo faz DELETE e resolve undefined em 204', async () => {
    fetch.mockResolvedValue({ ok: true, status: 204 });
    await expect(excluirTitulo('abc')).resolves.toBeUndefined();
    expect(fetch.mock.calls[0][1].method).toBe('DELETE');
  });

  test('falha de rede vira ApiError status 0', async () => {
    fetch.mockRejectedValue(new TypeError('fail'));
    const e = await listarTitulos().catch((x) => x);
    expect(e.status).toBe(0);
    expect(e.mensagem).toBe('Falha de conexão');
  });

  test('sem sessão lança ApiError 401 sem chamar fetch', async () => {
    supabase.auth.getSession.mockResolvedValueOnce({ data: { session: null } });
    const e = await listarTitulos().catch((x) => x);
    expect(e).toBeInstanceOf(ApiError);
    expect(e.status).toBe(401);
    expect(e.mensagem).toBe('Sessão expirada. Entre novamente.');
    expect(fetch).not.toHaveBeenCalled();
  });
});
