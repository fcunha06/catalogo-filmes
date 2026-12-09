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
