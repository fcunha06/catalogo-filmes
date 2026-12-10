import { test, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiError } from '../api';
import FormTitulo from './FormTitulo';

const montar = (props = {}) => {
  const onSalvar = vi.fn().mockResolvedValue(undefined);
  const onCancelar = vi.fn();
  render(<FormTitulo onSalvar={onSalvar} onCancelar={onCancelar} {...props} />);
  return { onSalvar, onCancelar };
};

test('submeter vazio mostra "Informe o título" e "Informe o ano" sem chamar onSalvar', async () => {
  const { onSalvar } = montar();
  await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
  expect(screen.getByText('Informe o título')).toBeInTheDocument();
  expect(screen.getByText('Informe o ano')).toBeInTheDocument();
  expect(screen.getByLabelText('Título')).toHaveAccessibleDescription('Informe o título');
  expect(onSalvar).not.toHaveBeenCalled();
});

test('ano fora do intervalo → "Ano inválido"', async () => {
  const { onSalvar } = montar();
  await userEvent.type(screen.getByLabelText('Título'), 'Duna');
  await userEvent.type(screen.getByLabelText('Ano'), '1800');
  await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
  expect(screen.getByText('Ano inválido')).toBeInTheDocument();
  expect(onSalvar).not.toHaveBeenCalled();
});

test('envia ano e avaliação como números (null sem avaliação) com padrões do novo título', async () => {
  const { onSalvar } = montar();
  await userEvent.type(screen.getByLabelText('Título'), '  Duna ');
  await userEvent.type(screen.getByLabelText('Ano'), '2021');
  await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
  expect(onSalvar).toHaveBeenCalledWith({ titulo: 'Duna', tipo: 'filme', genero: 'acao', ano: 2021, avaliacao: null, situacao: 'nao_assistido' });
  await userEvent.selectOptions(screen.getByLabelText('Avaliação'), '5');
  await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
  expect(onSalvar.mock.calls.at(-1)[0].avaliacao).toBe(5);
});

test('inicial preenche os campos', () => {
  montar({ inicial: { id: 'x', titulo: 'Matrix', tipo: 'filme', genero: 'ficcao_cientifica', ano: 1999, avaliacao: 4, situacao: 'assistido' } });
  expect(screen.getByLabelText('Título')).toHaveValue('Matrix');
  expect(screen.getByLabelText('Gênero')).toHaveValue('ficcao_cientifica');
  expect(screen.getByLabelText('Ano')).toHaveValue(1999);
  expect(screen.getByLabelText('Avaliação')).toHaveValue('4');
  expect(screen.getByLabelText('Situação')).toHaveValue('assistido');
});

test('ApiError 400 com campos → mensagem junto ao campo', async () => {
  const { onSalvar } = montar();
  onSalvar.mockRejectedValue(new ApiError(400, 'Dados inválidos', [{ campo: 'ano', mensagem: 'Ano deve ser até 2031' }]));
  await userEvent.type(screen.getByLabelText('Título'), 'Duna');
  await userEvent.type(screen.getByLabelText('Ano'), '2030');
  await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
  expect(await screen.findByText('Ano deve ser até 2031')).toBeInTheDocument();
  expect(screen.getByLabelText('Ano')).toHaveAccessibleDescription('Ano deve ser até 2031');
});

test('outro erro → role="alert" no diálogo; Cancelar chama onCancelar', async () => {
  const { onSalvar, onCancelar } = montar();
  onSalvar.mockRejectedValue(new ApiError(500, 'Erro interno'));
  await userEvent.type(screen.getByLabelText('Título'), 'Duna');
  await userEvent.type(screen.getByLabelText('Ano'), '2021');
  await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Erro interno');
  await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
  expect(onCancelar).toHaveBeenCalled();
});

test('campo do servidor sem campo no formulário cai no alerta geral', async () => {
  const { onSalvar } = montar();
  onSalvar.mockRejectedValue(new ApiError(400, 'Dados inválidos', [{ campo: 'user_id', mensagem: 'Campo não permitido' }]));
  await userEvent.type(screen.getByLabelText('Título'), 'Duna');
  await userEvent.type(screen.getByLabelText('Ano'), '2021');
  await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Dados inválidos');
});

test('enquanto salva, Cancelar fica desabilitado e Esc é ignorado', async () => {
  const { onSalvar, onCancelar } = montar();
  onSalvar.mockReturnValue(new Promise(() => {}));
  await userEvent.type(screen.getByLabelText('Título'), 'Duna');
  await userEvent.type(screen.getByLabelText('Ano'), '2021');
  await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
  expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled();
  fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }));
  expect(onCancelar).not.toHaveBeenCalled();
});
