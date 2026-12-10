import { useEffect, useState } from 'react';
import { TIPOS, GENEROS, SITUACOES, ROTULOS } from '../dominio';

function Seletor({ rotulo, valor, opcoes, onChange }) {
  return (
    <label>
      {rotulo}
      <select value={valor} onChange={(e) => onChange(e.target.value)}>
        <option value="">Todos</option>
        {opcoes.map((o) => <option key={o} value={o}>{ROTULOS[o]}</option>)}
      </select>
    </label>
  );
}

export default function Filtros({ estado, onChange, onLimpar }) {
  const [busca, setBusca] = useState(estado.titulo);
  useEffect(() => setBusca(estado.titulo), [estado.titulo]);
  const [anoMin, setAnoMin] = useState(estado.anoMin);
  const [anoMax, setAnoMax] = useState(estado.anoMax);
  useEffect(() => setAnoMin(estado.anoMin), [estado.anoMin]);
  useEffect(() => setAnoMax(estado.anoMax), [estado.anoMax]);
  // Só confirma o ano vazio ou com 4 dígitos, para não buscar a cada tecla.
  const anoValido = (v) => v === '' || /^\d{4}$/.test(v);
  const limpar = () => { setBusca(''); setAnoMin(''); setAnoMax(''); onLimpar(); };
  useEffect(() => {
    if (busca === estado.titulo) return undefined;
    const id = setTimeout(() => onChange({ titulo: busca }), 300);
    return () => clearTimeout(id);
  }, [busca, estado.titulo]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <form className="filtros" onSubmit={(e) => e.preventDefault()}>
      <label>
        Buscar por título
        <input type="search" value={busca} maxLength={200} onChange={(e) => setBusca(e.target.value)} />
      </label>
      <Seletor rotulo="Tipo" valor={estado.tipo} opcoes={TIPOS} onChange={(tipo) => onChange({ tipo })} />
      <Seletor rotulo="Gênero" valor={estado.genero} opcoes={GENEROS} onChange={(genero) => onChange({ genero })} />
      <Seletor rotulo="Situação" valor={estado.situacao} opcoes={SITUACOES} onChange={(situacao) => onChange({ situacao })} />
      <label>
        Ano de
        <input type="number" value={anoMin} onChange={(e) => { setAnoMin(e.target.value); if (anoValido(e.target.value)) onChange({ anoMin: e.target.value }); }} />
      </label>
      <label>
        Ano até
        <input type="number" value={anoMax} onChange={(e) => { setAnoMax(e.target.value); if (anoValido(e.target.value)) onChange({ anoMax: e.target.value }); }} />
      </label>
      <button type="button" onClick={limpar}>Limpar filtros</button>
    </form>
  );
}
