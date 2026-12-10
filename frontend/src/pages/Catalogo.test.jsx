import { test, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, within, waitFor, act, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../supabaseClient', () => ({ supabase: { auth: { signOut: vi.fn() } } }));
vi.mock('../api', async (orig) => ({ ...(await orig()), listarTitulos: vi.fn(), criarTitulo: vi.fn(), atualizarTitulo: vi.fn(), excluirTitulo: vi.fn() }));
import { supabase } from '../supabaseClient';
import { listarTitulos, criarTitulo, atualizarTitulo, excluirTitulo, ApiError } from '../api';
import Catalogo from './Catalogo';

const t = (o = {}) => ({ id: '1', titulo: 'Matrix', tipo: 'filme', genero: 'ficcao_cientifica', ano: 1999, avaliacao: 4, situacao: 'assistido', ...o });
const resp = (dados, o = {}) => ({ dados, pagina: 1, tamanho: 10, total: dados.length, totalPaginas: 1, ...o });
const ultima = () => listarTitulos.mock.calls.at(-1)[0];

beforeEach(() => {
  criarTitulo.mockReset(); atualizarTitulo.mockReset(); excluirTitulo.mockReset();
  window.history.replaceState(null, '', '/');
  listarTitulos.mockReset();
  listarTitulos.mockResolvedValue(resp([t(), t({ id: '2', titulo: 'Sem nota', avaliacao: null, tipo: 'serie', situacao: 'nao_assistido' })]));
});
afterEach(() => vi.useRealTimers());

test('renderiza linhas com rótulos e estrelas', async () => {
  render(<Catalogo />);
  expect(screen.getByText('Carregando…')).toBeInTheDocument();
  expect(await screen.findByText('Matrix')).toBeInTheDocument();
  const linha = screen.getByText('Matrix').closest('tr');
  expect(within(linha).getByText('Ficção científica')).toBeInTheDocument();
  expect(within(linha).getByText('Assistido')).toBeInTheDocument();
  expect(within(linha).getByLabelText('4 de 5')).toHaveTextContent('★★★★☆');
  expect(within(screen.getByText('Sem nota').closest('tr')).getByText('—')).toBeInTheDocument();
  expect(screen.getByText('2 títulos')).toBeInTheDocument();
  expect(screen.getByText('Meu catálogo')).toBeInTheDocument();
});

test('mudar filtro de gênero → nova chamada com genero e pagina volta a 1', async () => {
  window.history.replaceState(null, '', '/?pagina=3');
  render(<Catalogo />);
  await screen.findByText('Matrix');
  expect(ultima().pagina).toBe(3);
  await userEvent.selectOptions(screen.getByLabelText('Gênero'), 'drama');
  await waitFor(() => expect(ultima()).toMatchObject({ genero: 'drama', pagina: 1 }));
  expect(window.location.search).toBe('?genero=drama');
});

test('busca por título com debounce de 300 ms', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  render(<Catalogo />);
  await screen.findByText('Matrix');
  const n = listarTitulos.mock.calls.length;
  await user.type(screen.getByLabelText('Buscar por título'), 'mat');
  expect(listarTitulos.mock.calls.length).toBe(n);
  await act(async () => { vi.advanceTimersByTime(300); });
  await waitFor(() => expect(ultima()).toMatchObject({ titulo: 'mat', pagina: 1 }));
  expect(listarTitulos.mock.calls.length).toBe(n + 1);
});

test('ano só é enviado com 4 dígitos (ou vazio) e limpar filtros', async () => {
  render(<Catalogo />);
  await screen.findByText('Matrix');
  const n = listarTitulos.mock.calls.length;
  await userEvent.type(screen.getByLabelText('Ano de'), '199');
  expect(listarTitulos.mock.calls.length).toBe(n);
  fireEvent.change(screen.getByLabelText('Ano de'), { target: { value: '1990' } });
  await waitFor(() => expect(ultima().anoMin).toBe('1990'));
  expect(listarTitulos.mock.calls.length).toBe(n + 1);
  await userEvent.click(screen.getByRole('button', { name: 'Limpar filtros' }));
  await waitFor(() => expect(ultima().anoMin).toBe(''));
  expect(screen.getByLabelText('Ano de')).toHaveValue(null);
});

test('clicar em "Ano" → asc; de novo → desc; aria-sort atualiza', async () => {
  render(<Catalogo />);
  await screen.findByText('Matrix');
  const th = screen.getByRole('columnheader', { name: /Ano/ });
  expect(th).toHaveAttribute('aria-sort', 'none');
  await userEvent.click(within(th).getByRole('button'));
  await waitFor(() => expect(ultima()).toMatchObject({ ordenarPor: 'ano', ordem: 'asc' }));
  expect(screen.getByRole('columnheader', { name: /Ano/ })).toHaveAttribute('aria-sort', 'ascending');
  await userEvent.click(within(screen.getByRole('columnheader', { name: /Ano/ })).getByRole('button'));
  await waitFor(() => expect(ultima()).toMatchObject({ ordenarPor: 'ano', ordem: 'desc' }));
  expect(screen.getByRole('columnheader', { name: /Ano/ })).toHaveAttribute('aria-sort', 'descending');
});

test('Paginação: "Página 2 de 3", Anterior/Próxima desabilitados nas pontas', async () => {
  listarTitulos.mockResolvedValue(resp([t()], { pagina: 1, total: 25, totalPaginas: 3 }));
  const { unmount } = render(<Catalogo />);
  await screen.findByText('Página 1 de 3');
  expect(screen.getByRole('button', { name: 'Anterior' })).toBeDisabled();
  await userEvent.click(screen.getByRole('button', { name: 'Próxima' }));
  await waitFor(() => expect(ultima().pagina).toBe(2));
  expect(await screen.findByText('Página 2 de 3')).toBeInTheDocument();
  unmount();
  window.history.replaceState(null, '', '/?pagina=3');
  listarTitulos.mockResolvedValue(resp([t()], { pagina: 3, total: 25, totalPaginas: 3 }));
  render(<Catalogo />);
  await screen.findByText('Página 3 de 3');
  expect(screen.getByRole('button', { name: 'Próxima' })).toBeDisabled();
});

test('por página muda tamanho e volta à página 1', async () => {
  window.history.replaceState(null, '', '/?pagina=2');
  listarTitulos.mockResolvedValue(resp([t()], { pagina: 2, total: 25, totalPaginas: 3 }));
  render(<Catalogo />);
  await screen.findByText('Página 2 de 3');
  await userEvent.selectOptions(screen.getByLabelText('Por página'), '20');
  await waitFor(() => expect(ultima()).toMatchObject({ tamanho: 20, pagina: 1 }));
});

test('dados [] com total>0 → página vazia e volta para a primeira', async () => {
  window.history.replaceState(null, '', '/?pagina=9');
  listarTitulos.mockResolvedValue(resp([], { pagina: 9, total: 5, totalPaginas: 1 }));
  render(<Catalogo />);
  expect(await screen.findByText('Nenhum título nesta página')).toBeInTheDocument();
  listarTitulos.mockResolvedValue(resp([t()], { total: 5 }));
  await userEvent.click(screen.getByRole('button', { name: 'Ir para a primeira página' }));
  await waitFor(() => expect(ultima().pagina).toBe(1));
});

test('dados [] com total 0 → "Nenhum título cadastrado"', async () => {
  listarTitulos.mockResolvedValue(resp([], { total: 0, totalPaginas: 0 }));
  render(<Catalogo />);
  expect(await screen.findByText('Nenhum título cadastrado')).toBeInTheDocument();
});

test('erro da API → role="alert"', async () => {
  listarTitulos.mockRejectedValue(new ApiError(500, 'Erro interno'));
  render(<Catalogo />);
  expect(await screen.findByRole('alert')).toHaveTextContent('Erro interno');
});

test('400 de filtro → mostra a mensagem específica do campo', async () => {
  listarTitulos.mockRejectedValue(new ApiError(400, 'Dados inválidos', [{ campo: 'anoMin', mensagem: 'Ano mínimo não pode ser maior que o ano máximo' }]));
  render(<Catalogo />);
  expect(await screen.findByRole('alert')).toHaveTextContent('Ano mínimo não pode ser maior que o ano máximo');
});

test('ApiError 401 → signOut', async () => {
  listarTitulos.mockRejectedValue(new ApiError(401, 'Sessão expirada'));
  render(<Catalogo />);
  await waitFor(() => expect(supabase.auth.signOut).toHaveBeenCalled());
});

test('ignora resposta fora de ordem', async () => {
  let r1; listarTitulos.mockReturnValueOnce(new Promise((r) => { r1 = r; }));
  render(<Catalogo />);
  listarTitulos.mockResolvedValue(resp([t({ titulo: 'Novo' })]));
  await userEvent.selectOptions(screen.getByLabelText('Tipo'), 'filme');
  expect(await screen.findByText('Novo')).toBeInTheDocument();
  await act(async () => r1(resp([t({ titulo: 'Velho' })])));
  expect(screen.queryByText('Velho')).not.toBeInTheDocument();
});

test('Sair chama signOut', async () => {
  render(<Catalogo />);
  await screen.findByText('Matrix');
  await userEvent.click(screen.getByRole('button', { name: 'Sair' }));
  expect(supabase.auth.signOut).toHaveBeenCalled();
});

async function preencherENovo(titulo) {
  await userEvent.click(screen.getByRole('button', { name: 'Novo título' }));
  await userEvent.type(screen.getByLabelText('Título'), titulo);
  await userEvent.type(screen.getByLabelText('Ano'), '2021');
  await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
}

test('após salvar, lista recarrega e mostra o título novo; foco volta ao botão', async () => {
  render(<Catalogo />);
  await screen.findByText('Matrix');
  criarTitulo.mockResolvedValue({});
  listarTitulos.mockResolvedValue(resp([t(), t({ id: '3', titulo: 'Duna' })]));
  await preencherENovo('Duna');
  expect(criarTitulo).toHaveBeenCalledWith(expect.objectContaining({ titulo: 'Duna', ano: 2021 }));
  expect(await screen.findByText('Duna')).toBeInTheDocument();
  await waitFor(() => expect(screen.queryByText('Carregando…')).not.toBeInTheDocument());
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Novo título' })).toHaveFocus();
});

test('Cancelar fecha o diálogo e devolve o foco', async () => {
  render(<Catalogo />);
  await screen.findByText('Matrix');
  await userEvent.click(screen.getByRole('button', { name: 'Novo título' }));
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Novo título' })).toHaveFocus();
  expect(criarTitulo).not.toHaveBeenCalled();
});

test('editar preenche valores e chama atualizarTitulo(id, dados)', async () => {
  render(<Catalogo />);
  await screen.findByText('Matrix');
  atualizarTitulo.mockResolvedValue({});
  const botao = screen.getByRole('button', { name: 'Editar Matrix' });
  await userEvent.click(botao);
  expect(screen.getByLabelText('Título')).toHaveValue('Matrix');
  await userEvent.clear(screen.getByLabelText('Título'));
  await userEvent.type(screen.getByLabelText('Título'), 'Matrix 2');
  await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
  await waitFor(() => expect(atualizarTitulo).toHaveBeenCalledWith('1', { titulo: 'Matrix 2', tipo: 'filme', genero: 'ficcao_cientifica', ano: 1999, avaliacao: 4, situacao: 'assistido' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  await waitFor(() => expect(screen.queryByText('Carregando…')).not.toBeInTheDocument());
  expect(screen.getByRole('button', { name: 'Editar Matrix' })).toHaveFocus();
});

test('excluir: cancelar na confirmação não chama; confirmar chama e recarrega', async () => {
  const confirmar = vi.spyOn(window, 'confirm').mockReturnValue(false);
  render(<Catalogo />);
  await screen.findByText('Matrix');
  await userEvent.click(screen.getByRole('button', { name: 'Excluir Matrix' }));
  expect(confirmar).toHaveBeenCalledWith('Excluir "Matrix"?');
  expect(excluirTitulo).not.toHaveBeenCalled();
  confirmar.mockReturnValue(true);
  excluirTitulo.mockResolvedValue(undefined);
  const n = listarTitulos.mock.calls.length;
  await userEvent.click(screen.getByRole('button', { name: 'Excluir Matrix' }));
  expect(excluirTitulo).toHaveBeenCalledWith('1');
  await waitFor(() => expect(listarTitulos.mock.calls.length).toBe(n + 1));
  await waitFor(() => expect(screen.queryByText('Carregando…')).not.toBeInTheDocument());
  expect(screen.getByRole('button', { name: 'Novo título' })).toHaveFocus();
  confirmar.mockRestore();
});

test('excluir o único item da página 2 volta para a página 1', async () => {
  window.history.replaceState(null, '', '/?pagina=2');
  listarTitulos.mockResolvedValue(resp([t()], { pagina: 2, total: 11, totalPaginas: 2 }));
  const confirmar = vi.spyOn(window, 'confirm').mockReturnValue(true);
  excluirTitulo.mockResolvedValue(undefined);
  render(<Catalogo />);
  await screen.findByText('Matrix');
  await userEvent.click(screen.getByRole('button', { name: 'Excluir Matrix' }));
  await waitFor(() => expect(ultima().pagina).toBe(1));
  confirmar.mockRestore();
});

test('falha ao excluir mostra alerta e mantém a tabela', async () => {
  const confirmar = vi.spyOn(window, 'confirm').mockReturnValue(true);
  excluirTitulo.mockRejectedValue(new ApiError(404, 'Título não encontrado'));
  render(<Catalogo />);
  await screen.findByText('Matrix');
  await userEvent.click(screen.getByRole('button', { name: 'Excluir Matrix' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Título não encontrado');
  expect(screen.getByText('Matrix')).toBeInTheDocument();
  confirmar.mockRestore();
});

test('Limpar filtros limpa a busca local e cancela o debounce pendente', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  render(<Catalogo />);
  await screen.findByText('Matrix');
  await user.type(screen.getByLabelText('Buscar por título'), 'ab');
  await user.click(screen.getByRole('button', { name: 'Limpar filtros' }));
  expect(screen.getByLabelText('Buscar por título')).toHaveValue('');
  const n = listarTitulos.mock.calls.length;
  await act(async () => { vi.advanceTimersByTime(500); });
  expect(listarTitulos.mock.calls.length).toBe(n);
  expect(ultima().titulo).toBe('');
});

test('total 0 com filtro ativo → "Nenhum título encontrado com esses filtros"', async () => {
  window.history.replaceState(null, '', '/?genero=drama');
  listarTitulos.mockResolvedValue(resp([], { total: 0, totalPaginas: 0 }));
  render(<Catalogo />);
  expect(await screen.findByText('Nenhum título encontrado com esses filtros')).toBeInTheDocument();
});

test('ordenar e limpar filtros voltam à página 1', async () => {
  window.history.replaceState(null, '', '/?pagina=3&genero=drama');
  listarTitulos.mockResolvedValue(resp([t()], { pagina: 3, total: 25, totalPaginas: 3 }));
  render(<Catalogo />);
  await screen.findByText('Página 3 de 3');
  await userEvent.click(within(screen.getByRole('columnheader', { name: /Título/ })).getByRole('button'));
  await waitFor(() => expect(ultima()).toMatchObject({ ordenarPor: 'titulo', pagina: 1 }));
  await userEvent.click(screen.getByRole('button', { name: 'Próxima' }));
  await waitFor(() => expect(ultima().pagina).toBe(2));
  await userEvent.click(screen.getByRole('button', { name: 'Limpar filtros' }));
  await waitFor(() => expect(ultima()).toMatchObject({ genero: '', pagina: 1 }));
});

test('erro some quando nova busca começa', async () => {
  listarTitulos.mockRejectedValueOnce(new ApiError(500, 'Erro interno'));
  render(<Catalogo />);
  await screen.findByRole('alert');
  listarTitulos.mockReturnValue(new Promise(() => {}));
  await userEvent.selectOptions(screen.getByLabelText('Tipo'), 'filme');
  await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
});

test('recarregar mantém a tabela montada com status "Carregando…"', async () => {
  render(<Catalogo />);
  await screen.findByText('Matrix');
  let fim;
  listarTitulos.mockReturnValue(new Promise((r) => { fim = r; }));
  await userEvent.selectOptions(screen.getByLabelText('Gênero'), 'drama');
  expect(await screen.findByRole('status')).toHaveTextContent('Carregando…');
  expect(screen.getByText('Matrix')).toBeInTheDocument();
  await act(async () => { fim(resp([t({ id: '9', titulo: 'Interestelar' })])); });
  expect(await screen.findByText('Interestelar')).toBeInTheDocument();
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
});

test('tabela fica numa região rolável acessível', async () => {
  render(<Catalogo />);
  await screen.findByText('Matrix');
  const regiao = screen.getByRole('region', { name: 'Títulos' });
  expect(regiao).toHaveAttribute('tabindex', '0');
  expect(within(regiao).getByRole('table')).toBeInTheDocument();
});

test('Esc (evento cancel) fecha o diálogo e devolve o foco', async () => {
  render(<Catalogo />);
  await screen.findByText('Matrix');
  await userEvent.click(screen.getByRole('button', { name: 'Novo título' }));
  fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Novo título' })).toHaveFocus();
});

test('clique duplo em Excluir não envia duas exclusões', async () => {
  const confirmar = vi.spyOn(window, 'confirm').mockReturnValue(true);
  excluirTitulo.mockReturnValue(new Promise(() => {}));
  render(<Catalogo />);
  await screen.findByText('Matrix');
  const b = screen.getByRole('button', { name: 'Excluir Matrix' });
  await userEvent.click(b);
  await userEvent.click(b);
  expect(excluirTitulo).toHaveBeenCalledTimes(1);
  confirmar.mockRestore();
});
