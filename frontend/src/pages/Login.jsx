import { useState } from 'react';
import { supabase } from '../supabaseClient';

function traduzir(error, criando) {
  if (criando) return 'Não foi possível criar a conta. Tente novamente.';
  return error.message === 'Invalid login credentials'
    ? 'E-mail ou senha inválidos'
    : 'Não foi possível entrar. Tente novamente.';
}

export default function Login() {
  const [criando, setCriando] = useState(false);
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');
  const [pendente, setPendente] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    setErro('');
    setAviso('');
    setPendente(true);
    try {
      const cred = { email, password: senha };
      const { data, error } = criando
        ? await supabase.auth.signUp(cred)
        : await supabase.auth.signInWithPassword(cred);
      if (error) setErro(traduzir(error, criando));
      else if (criando && !data?.session) setAviso('Conta criada. Confirme seu e-mail para entrar.');
    } catch {
      setErro(traduzir({}, criando));
    } finally {
      setPendente(false);
    }
  }

  const rotulo = criando ? 'Criar conta' : 'Entrar';
  return (
    <main className="cartao">
      <h1>{rotulo}</h1>
      <form onSubmit={enviar}>
        <label>
          E-mail
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        </label>
        <label>
          Senha
          <input type="password" required minLength={6} value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete={criando ? 'new-password' : 'current-password'} />
        </label>
        {erro && <p role="alert" className="erro">{erro}</p>}
        {aviso && <p role="status">{aviso}</p>}
        <button type="submit" disabled={pendente}>{rotulo}</button>
      </form>
      <button type="button" onClick={() => { setCriando(!criando); setErro(''); setAviso(''); }}>
        {criando ? 'Já tenho conta' : 'Criar conta'}
      </button>
    </main>
  );
}
