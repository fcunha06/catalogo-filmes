import { useEffect, useRef, useState } from 'react';
import { TIPOS, GENEROS, SITUACOES, ROTULOS } from '../dominio';

const ANO_MIN = 1888;
const CAMPOS = ['titulo', 'tipo', 'genero', 'ano', 'avaliacao', 'situacao'];

function validar({ titulo, ano }) {
  const e = {};
  if (!titulo.trim()) e.titulo = 'Informe o título';
  if (ano === '') e.ano = 'Informe o ano';
  else if (!Number.isInteger(Number(ano)) || Number(ano) < ANO_MIN || Number(ano) > new Date().getFullYear() + 5) e.ano = 'Ano inválido';
  return e;
}

function Campo({ id, rotulo, erro, children }) {
  return (
    <div className="campo">
      <label htmlFor={id}>{rotulo}</label>
      {children({ id, 'aria-invalid': erro ? true : undefined, 'aria-describedby': erro ? `${id}-erro` : undefined })}
      {erro && <p id={`${id}-erro`} className="erro">{erro}</p>}
    </div>
  );
}

export default function FormTitulo({ inicial, onSalvar, onCancelar }) {
  const ref = useRef(null);
  const [v, setV] = useState({
    titulo: inicial?.titulo ?? '',
    tipo: inicial?.tipo ?? 'filme',
    genero: inicial?.genero ?? GENEROS[0],
    ano: inicial?.ano != null ? String(inicial.ano) : '',
    avaliacao: inicial?.avaliacao != null ? String(inicial.avaliacao) : '',
    situacao: inicial?.situacao ?? 'nao_assistido',
  });
  const [erros, setErros] = useState({});
  const [erroGeral, setErroGeral] = useState('');
  const [pendente, setPendente] = useState(false);

  useEffect(() => {
    const d = ref.current;
    if (d.open) return;
    if (d.showModal) d.showModal(); else d.setAttribute('open', ''); // jsdom não tem showModal
  }, []);

  const set = (k) => (e) => setV((x) => ({ ...x, [k]: e.target.value }));

  async function enviar(e) {
    e.preventDefault();
    const errs = validar(v);
    setErros(errs);
    setErroGeral('');
    if (Object.keys(errs).length) return;
    setPendente(true);
    try {
      await onSalvar({
        titulo: v.titulo.trim(), tipo: v.tipo, genero: v.genero, ano: Number(v.ano),
        avaliacao: v.avaliacao === '' ? null : Number(v.avaliacao), situacao: v.situacao,
      });
    } catch (err) {
      const campos = {};
      for (const c of err.campos ?? []) if (CAMPOS.includes(c.campo)) campos[c.campo] ??= c.mensagem;
      setErros(campos);
      if (!Object.keys(campos).length) setErroGeral(err.mensagem || 'Erro inesperado');
    }
    setPendente(false);
  }

  const opcoes = (lista) => lista.map((o) => <option key={o} value={o}>{ROTULOS[o]}</option>);
  return (
    <dialog ref={ref} aria-labelledby="form-titulo-h" onCancel={(e) => { e.preventDefault(); if (!pendente) onCancelar(); }}>
      <form onSubmit={enviar} noValidate>
        <h2 id="form-titulo-h">{inicial ? 'Editar título' : 'Novo título'}</h2>
        <Campo id="f-titulo" rotulo="Título" erro={erros.titulo}>
          {(p) => <input {...p} type="text" maxLength={200} value={v.titulo} onChange={set('titulo')} />}
        </Campo>
        <div className="linha">
          <Campo id="f-tipo" rotulo="Tipo" erro={erros.tipo}>
            {(p) => <select {...p} value={v.tipo} onChange={set('tipo')}>{opcoes(TIPOS)}</select>}
          </Campo>
          <Campo id="f-genero" rotulo="Gênero" erro={erros.genero}>
            {(p) => <select {...p} value={v.genero} onChange={set('genero')}>{opcoes(GENEROS)}</select>}
          </Campo>
        </div>
        <div className="linha">
          <Campo id="f-ano" rotulo="Ano" erro={erros.ano}>
            {(p) => <input {...p} type="number" value={v.ano} onChange={set('ano')} />}
          </Campo>
          <Campo id="f-avaliacao" rotulo="Avaliação" erro={erros.avaliacao}>
            {(p) => (
              <select {...p} value={v.avaliacao} onChange={set('avaliacao')}>
                <option value="">Sem avaliação</option>
                {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            )}
          </Campo>
        </div>
        <Campo id="f-situacao" rotulo="Situação" erro={erros.situacao}>
          {(p) => <select {...p} value={v.situacao} onChange={set('situacao')}>{opcoes(SITUACOES)}</select>}
        </Campo>
        {erroGeral && <p role="alert" className="erro">{erroGeral}</p>}
        <div className="acoes-form">
          <button type="button" className="secundario" disabled={pendente} onClick={onCancelar}>Cancelar</button>
          <button type="submit" disabled={pendente}>Salvar</button>
        </div>
      </form>
    </dialog>
  );
}
