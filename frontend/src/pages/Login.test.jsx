import { test, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../supabaseClient', () => ({
  supabase: { auth: { signInWithPassword: vi.fn(), signUp: vi.fn() } },
}));
import { supabase } from '../supabaseClient';
import Login from './Login';

test('alterna entre Entrar e Criar conta', async () => {
  const u = userEvent.setup();
  render(<Login />);
  expect(screen.getByRole('button', { name: 'Entrar' })).toBeInTheDocument();
  await u.click(screen.getByRole('button', { name: 'Criar conta' }));
  expect(screen.getByRole('button', { name: 'Criar conta' })).toHaveAttribute('type', 'submit');
  expect(screen.getByRole('button', { name: 'Já tenho conta' })).toBeInTheDocument();
});

test('erro do supabase aparece em role=alert, em português', async () => {
  supabase.auth.signInWithPassword.mockResolvedValue({ data: {}, error: { message: 'Invalid login credentials' } });
  const u = userEvent.setup();
  render(<Login />);
  await u.type(screen.getByLabelText('E-mail'), 'a@b.com');
  await u.type(screen.getByLabelText('Senha'), '123456');
  await u.click(screen.getByRole('button', { name: 'Entrar' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha inválidos');
});

test('outro erro usa mensagem genérica', async () => {
  supabase.auth.signInWithPassword.mockResolvedValue({ data: {}, error: { message: 'boom' } });
  const u = userEvent.setup();
  render(<Login />);
  await u.type(screen.getByLabelText('E-mail'), 'a@b.com');
  await u.type(screen.getByLabelText('Senha'), '123456');
  await u.click(screen.getByRole('button', { name: 'Entrar' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível entrar. Tente novamente.');
});

test('login envia credenciais ao signInWithPassword', async () => {
  supabase.auth.signInWithPassword.mockResolvedValue({ data: { session: {} }, error: null });
  const u = userEvent.setup();
  render(<Login />);
  await u.type(screen.getByLabelText('E-mail'), 'a@b.com');
  await u.type(screen.getByLabelText('Senha'), '123456');
  await u.click(screen.getByRole('button', { name: 'Entrar' }));
  expect(supabase.auth.signInWithPassword).toHaveBeenLastCalledWith({ email: 'a@b.com', password: '123456' });
});

test('criar conta usa signUp e avisa confirmação de e-mail', async () => {
  supabase.auth.signUp.mockResolvedValue({ data: { session: null }, error: null });
  const u = userEvent.setup();
  render(<Login />);
  await u.click(screen.getByRole('button', { name: 'Criar conta' }));
  await u.type(screen.getByLabelText('E-mail'), 'a@b.com');
  await u.type(screen.getByLabelText('Senha'), '123456');
  await u.click(screen.getByRole('button', { name: 'Criar conta' }));
  expect(supabase.auth.signUp).toHaveBeenCalledWith({ email: 'a@b.com', password: '123456' });
  expect(await screen.findByRole('status')).toHaveTextContent('Confirme seu e-mail');
});

test('falha no cadastro mostra mensagem de criação de conta', async () => {
  supabase.auth.signUp.mockResolvedValue({ data: {}, error: { message: 'boom' } });
  const u = userEvent.setup();
  render(<Login />);
  await u.click(screen.getByRole('button', { name: 'Criar conta' }));
  await u.type(screen.getByLabelText('E-mail'), 'a@b.com');
  await u.type(screen.getByLabelText('Senha'), '123456');
  await u.click(screen.getByRole('button', { name: 'Criar conta' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível criar a conta. Tente novamente.');
});

test('botão fica desabilitado enquanto pendente', async () => {
  let resolver;
  supabase.auth.signInWithPassword.mockReturnValue(new Promise((r) => { resolver = r; }));
  const u = userEvent.setup();
  render(<Login />);
  await u.type(screen.getByLabelText('E-mail'), 'a@b.com');
  await u.type(screen.getByLabelText('Senha'), '123456');
  await u.click(screen.getByRole('button', { name: 'Entrar' }));
  expect(screen.getByRole('button', { name: 'Entrar' })).toBeDisabled();
  resolver({ data: {}, error: null });
  await vi.waitFor(() => expect(screen.getByRole('button', { name: 'Entrar' })).toBeEnabled());
});
