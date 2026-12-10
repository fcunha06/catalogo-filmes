import { TAMANHOS } from '../estadoUrl';

export default function Paginacao({ pagina, totalPaginas, tamanho, onPagina, onTamanho }) {
  return (
    <nav className="paginacao" aria-label="Paginação">
      <button type="button" disabled={pagina <= 1} onClick={() => onPagina(pagina - 1)}>Anterior</button>
      <span>Página {pagina} de {totalPaginas}</span>
      <button type="button" disabled={pagina >= totalPaginas} onClick={() => onPagina(pagina + 1)}>Próxima</button>
      <label>
        Por página
        <select value={tamanho} onChange={(e) => onTamanho(Number(e.target.value))}>
          {TAMANHOS.map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </label>
    </nav>
  );
}
