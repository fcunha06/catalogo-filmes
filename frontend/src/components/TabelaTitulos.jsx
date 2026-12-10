import { ROTULOS } from '../dominio';

const COLUNAS = [
  ['titulo', 'Título', true], ['tipo', 'Tipo'], ['genero', 'Gênero'],
  ['ano', 'Ano', true], ['avaliacao', 'Avaliação', true], ['situacao', 'Situação'],
];

function Estrelas({ n }) {
  if (n == null) return '—';
  return <span aria-label={`${n} de 5`}>{'★'.repeat(n)}{'☆'.repeat(5 - n)}</span>;
}

export default function TabelaTitulos({ dados, ordenarPor, ordem, onOrdenar, onEditar, onExcluir }) {
  const sort = (campo) => (ordenarPor !== campo ? 'none' : ordem === 'asc' ? 'ascending' : 'descending');
  return (
    <div className="tabela-rolagem" role="region" aria-label="Títulos" tabIndex={0}>
    <table>
      <thead>
        <tr>
          {COLUNAS.map(([campo, nome, ordenavel]) => (
            <th key={campo} scope="col" aria-sort={ordenavel ? sort(campo) : undefined}>
              {ordenavel ? (
                <button type="button" onClick={() => onOrdenar(campo)}>
                  {nome}{ordenarPor === campo ? (ordem === 'asc' ? ' ▲' : ' ▼') : ''}
                </button>
              ) : nome}
            </th>
          ))}
          <th scope="col">Ações</th>
        </tr>
      </thead>
      <tbody>
        {dados.map((t) => (
          <tr key={t.id}>
            <td>{t.titulo}</td>
            <td>{ROTULOS[t.tipo]}</td>
            <td>{ROTULOS[t.genero]}</td>
            <td>{t.ano}</td>
            <td><Estrelas n={t.avaliacao} /></td>
            <td>{ROTULOS[t.situacao]}</td>
            <td className="acoes">
              <button type="button" className="secundario" aria-label={`Editar ${t.titulo}`} onClick={() => onEditar(t)}>Editar</button>
              <button type="button" className="perigo" aria-label={`Excluir ${t.titulo}`} onClick={() => onExcluir(t)}>Excluir</button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
    </div>
  );
}
