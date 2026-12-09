import { createClient } from '@supabase/supabase-js';

// Só a anon key vai para o front; o acesso real é decidido no servidor/RLS.
export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL || 'http://localhost:54321',
  import.meta.env.VITE_SUPABASE_ANON_KEY || 'anon-key-ausente',
);
