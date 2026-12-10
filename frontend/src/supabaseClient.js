import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const chave = import.meta.env.VITE_SUPABASE_ANON_KEY;
const teste = import.meta.env.MODE === 'test';

if (!teste && (!url || !chave)) {
  throw new Error('Configuração ausente: VITE_SUPABASE_URL/VITE_SUPABASE_ANON_KEY');
}

// Só a anon key vai para o front; o acesso real é decidido no servidor/RLS.
// Só e-mail+senha: sem sessão vinda da URL (evita login CSRF/troca de sessão).
export const supabase = createClient(url || 'http://localhost:54321', chave || 'anon-key-teste', {
  auth: { detectSessionInUrl: false, flowType: 'pkce' },
});
