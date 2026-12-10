import { test, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

vi.mock('./supabaseClient', () => ({
  supabase: {
    auth: {
      getSession: vi.fn(),
      onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
      signOut: vi.fn(),
    },
  },
}));
import { supabase } from './supabaseClient';
import App from './App';

test('sem sessão mostra Login', async () => {
  supabase.auth.getSession.mockResolvedValue({ data: { session: null } });
  render(<App />);
  expect(await screen.findByLabelText('E-mail')).toBeInTheDocument();
});

test('com sessão mostra o catálogo', async () => {
  supabase.auth.getSession.mockResolvedValue({ data: { session: { access_token: 't' } } });
  render(<App />);
  expect(await screen.findByText('Meu catálogo')).toBeInTheDocument();
});
