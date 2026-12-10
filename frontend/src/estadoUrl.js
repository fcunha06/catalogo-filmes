import { TIPOS, GENEROS, SITUACOES, ORDENAVEIS } from './dominio';

export const TAMANHOS = [5, 10, 20, 50];
export const PADROES = { pagina: 1, tamanho: 10, ordenarPor: 'criado_em', ordem: 'desc', titulo: '', tipo: '', genero: '', situacao: '', anoMin: '', anoMax: '' };

const inteiro = (v) => (/^\d{1,9}$/.test(v ?? '') ? Number(v) : null);
const em = (lista, v, padrao) => (lista.includes(v) ? v : padrao);

export function lerEstado(search) {
  const p = new URLSearchParams(search);
  const pagina = inteiro(p.get('pagina'));
  const tamanho = inteiro(p.get('tamanho'));
  return {
    pagina: pagina >= 1 ? pagina : PADROES.pagina,
    tamanho: em(TAMANHOS, tamanho, PADROES.tamanho),
    ordenarPor: em(ORDENAVEIS, p.get('ordenarPor'), PADROES.ordenarPor),
    ordem: em(['asc', 'desc'], p.get('ordem'), PADROES.ordem),
    titulo: (p.get('titulo') ?? '').slice(0, 200),
    tipo: em(TIPOS, p.get('tipo'), ''),
    genero: em(GENEROS, p.get('genero'), ''),
    situacao: em(SITUACOES, p.get('situacao'), ''),
    anoMin: inteiro(p.get('anoMin')) === null ? '' : p.get('anoMin'),
    anoMax: inteiro(p.get('anoMax')) === null ? '' : p.get('anoMax'),
  };
}

export function escreverEstado(estado) {
  const qs = new URLSearchParams();
  for (const k of Object.keys(PADROES)) if (estado[k] !== PADROES[k] && estado[k] !== '' && estado[k] != null) qs.set(k, estado[k]);
  const s = qs.toString();
  return s ? `?${s}` : '';
}
