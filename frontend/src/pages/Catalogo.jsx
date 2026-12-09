import { useEffect, useRef, useState } from 'react';
import { supabase } from '../supabaseClient';
import { listarTitulos } from '../api';
import { lerEstado, escreverEstado } from '../estadoUrl';
import Filtros from '../components/Filtros';
import TabelaTitulos from '../components/TabelaTitulos';
import Paginacao from '../components/Paginacao';

export default function Catalogo({ onNovo }) {
  const [estado, setEstado] = useState(() => lerEstado(window.location.search));
  const [resp, setResp] = useState(null);
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);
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
        else setErro(e.mensagem || 'Erro inesperado');
      })
      .finally(() => { if (req === ultimaReq.current) setCarregando(false); });
  }, [estado]);

  const alterar = (patch) => setEstado((e) => ({ ...e, pagina: 1, ...patch }));
  const ordenar = (campo) => alterar(estado.ordenarPor === campo
    ? { ordem: estado.ordem === 'asc' ? 'desc' : 'asc' }
    : { ordenarPor: campo, ordem: 'asc' });
  const limpar = () => alterar({ titulo: '', tipo: '', genero: '', situacao: '', anoMin: '', anoMax: '' });

  const dados = resp?.dados ?? [];
  let corpo;
  if (carregando) corpo = <p>Carregando…</p>;
  else if (erro) corpo = null;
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
        <TabelaTitulos dados={dados} ordenarPor={estado.ordenarPor} ordem={estado.ordem} onOrdenar={ordenar} />
        <Paginacao pagina={estado.pagina} totalPaginas={resp.totalPaginas} tamanho={estado.tamanho}
          onPagina={(pagina) => setEstado((e) => ({ ...e, pagina }))} onTamanho={(tamanho) => alterar({ tamanho })} />
      </>
    );
  }

  return (
    <main className="cartao">
      <h1>Meu catálogo</h1>
      <button onClick={() => supabase.auth.signOut()}>Sair</button>
      {onNovo && <button type="button" onClick={onNovo}>Novo título</button>}
      <Filtros estado={estado} onChange={alterar} onLimpar={limpar} />
      {erro && <p role="alert">{erro}</p>}
      {!erro && !carregando && resp && <p>{resp.total} {resp.total === 1 ? 'título' : 'títulos'}</p>}
      {corpo}
    </main>
  );
}
