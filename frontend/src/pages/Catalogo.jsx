import { useEffect, useRef, useState } from 'react';
import { supabase } from '../supabaseClient';
import { listarTitulos, criarTitulo, atualizarTitulo, excluirTitulo } from '../api';
import { lerEstado, escreverEstado } from '../estadoUrl';
import Filtros from '../components/Filtros';
import TabelaTitulos from '../components/TabelaTitulos';
import Paginacao from '../components/Paginacao';
import FormTitulo from '../components/FormTitulo';

export default function Catalogo() {
  const [estado, setEstado] = useState(() => lerEstado(window.location.search));
  const [resp, setResp] = useState(null);
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [versao, setVersao] = useState(0); // incrementar recarrega a lista
  const [dialogo, setDialogo] = useState(null); // { titulo } — titulo null = novo
  const [erroAcao, setErroAcao] = useState('');
  const origem = useRef(null);
  const novoRef = useRef(null);
  const excluindo = useRef(false);
  const ultimaReq = useRef(0);

  useEffect(() => {
    window.history.replaceState(null, '', escreverEstado(estado) || window.location.pathname);
    const req = ++ultimaReq.current;
    setCarregando(true);
    setErro('');
    listarTitulos(estado)
      .then((r) => { if (req === ultimaReq.current) { setResp(r); setErro(''); } })
      .catch((e) => {
        if (req !== ultimaReq.current) return;
        if (e.status === 401) supabase.auth.signOut();
        else setErro(e.campos?.[0]?.mensagem || e.mensagem || 'Erro inesperado');
      })
      .finally(() => { if (req === ultimaReq.current) setCarregando(false); });
  }, [estado, versao]);

  const alterar = (patch) => setEstado((e) => ({ ...e, pagina: 1, ...patch }));
  const ordenar = (campo) => alterar(estado.ordenarPor === campo
    ? { ordem: estado.ordem === 'asc' ? 'desc' : 'asc' }
    : { ordenarPor: campo, ordem: 'asc' });
  const limpar = () => alterar({ titulo: '', tipo: '', genero: '', situacao: '', anoMin: '', anoMax: '' });

  const recarregar = () => setVersao((n) => n + 1);
  const abrir = (titulo) => { origem.current = document.activeElement; setErroAcao(''); setDialogo({ titulo }); };
  const fechar = () => { setDialogo(null); origem.current?.focus?.(); };
  const falhou = (e) => { if (e.status === 401) supabase.auth.signOut(); return e; };

  const salvar = async (campos) => {
    try {
      if (dialogo.titulo) await atualizarTitulo(dialogo.titulo.id, campos);
      else await criarTitulo(campos);
    } catch (e) { throw falhou(e); }
    fechar();
    recarregar();
  };

  const excluir = async (t) => {
    if (excluindo.current || !window.confirm(`Excluir "${t.titulo}"?`)) return;
    excluindo.current = true;
    setErroAcao('');
    try {
      await excluirTitulo(t.id);
    } catch (e) { setErroAcao(falhou(e).mensagem || 'Erro inesperado'); return; } finally { excluindo.current = false; }
    novoRef.current?.focus(); // a linha some: o foco vai para um ponto estável
    if (dados.length === 1 && estado.pagina > 1) setEstado((e) => ({ ...e, pagina: e.pagina - 1 }));
    else recarregar();
  };

  const dados = resp?.dados ?? [];
  let corpo;
  if (erro || !resp) corpo = null;
  else if (dados.length === 0 && resp?.total > 0) {
    corpo = (
      <div>
        <p>Nenhum título nesta página</p>
        <button type="button" onClick={() => alterar({})}>Ir para a primeira página</button>
      </div>
    );
  } else if (dados.length === 0) {
    const filtrado = ['titulo', 'tipo', 'genero', 'situacao', 'anoMin', 'anoMax'].some((k) => estado[k] !== '');
    corpo = <p>{filtrado ? 'Nenhum título encontrado com esses filtros' : 'Nenhum título cadastrado'}</p>;
  }
  else {
    corpo = (
      <>
        <TabelaTitulos dados={dados} ordenarPor={estado.ordenarPor} ordem={estado.ordem} onOrdenar={ordenar} onEditar={abrir} onExcluir={excluir} />
        <Paginacao pagina={estado.pagina} totalPaginas={resp.totalPaginas} tamanho={estado.tamanho}
          onPagina={(pagina) => setEstado((e) => ({ ...e, pagina }))} onTamanho={(tamanho) => alterar({ tamanho })} />
      </>
    );
  }

  return (
    <main className="pagina">
      <header className="topo">
        <h1>Meu catálogo</h1>
        <div className="topo-acoes">
          <button type="button" ref={novoRef} onClick={() => abrir(null)}>Novo título</button>
          <button type="button" className="secundario" onClick={() => supabase.auth.signOut()}>Sair</button>
        </div>
      </header>
      <Filtros estado={estado} onChange={alterar} onLimpar={limpar} />
      {erro && <p role="alert" className="erro">{erro}</p>}
      {erroAcao && <p role="alert" className="erro">{erroAcao}</p>}
      {!erro && !carregando && resp && <p>{resp.total} {resp.total === 1 ? 'título' : 'títulos'}</p>}
      {carregando && <p role="status">Carregando…</p>}
      {corpo}
      {dialogo && <FormTitulo inicial={dialogo.titulo ?? undefined} onSalvar={salvar} onCancelar={fechar} />}
    </main>
  );
}
