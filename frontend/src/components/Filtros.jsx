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
  useEffect(() => {
    if (busca === estado.titulo) return undefined;
    const id = setTimeout(() => onChange({ titulo: busca }), 300);
    return () => clearTimeout(id);
  }, [busca]); // eslint-disable-line react-hooks/exhaustive-deps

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
        <input type="number" value={estado.anoMin} onChange={(e) => onChange({ anoMin: e.target.value })} />
      </label>
      <label>
        Ano até
        <input type="number" value={estado.anoMax} onChange={(e) => onChange({ anoMax: e.target.value })} />
      </label>
      <button type="button" onClick={onLimpar}>Limpar filtros</button>
    </form>
  );
}
