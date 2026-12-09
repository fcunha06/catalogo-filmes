import { supabase } from '../supabaseClient';

// Placeholder até a Task 8.
export default function Catalogo() {
  return (
    <main className="cartao">
      <h1>Meu catálogo</h1>
      <button onClick={() => supabase.auth.signOut()}>Sair</button>
    </main>
  );
}
