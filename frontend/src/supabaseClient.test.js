import { test, expect, vi } from 'vitest';

test('fora de teste, sem variáveis VITE_ lança erro explícito', async () => {
  vi.resetModules();
  vi.stubEnv('MODE', 'production');
  vi.stubEnv('VITE_SUPABASE_URL', '');
  vi.stubEnv('VITE_SUPABASE_ANON_KEY', '');
  await expect(import('./supabaseClient')).rejects.toThrow('Configuração ausente: VITE_SUPABASE_URL/VITE_SUPABASE_ANON_KEY');
  vi.unstubAllEnvs();
});
