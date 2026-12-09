import { test, expect } from 'vitest';
import { lerEstado, escreverEstado } from './estadoUrl';

const padroes = { pagina: 1, tamanho: 10, ordenarPor: 'criado_em', ordem: 'desc', titulo: '', tipo: '', genero: '', situacao: '', anoMin: '', anoMax: '' };

test('lerEstado("") → padrões; escreverEstado(padrões) → ""', () => {
  expect(lerEstado('')).toEqual(padroes);
  expect(escreverEstado(padroes)).toBe('');
});

test('escreverEstado({...padrões, genero:"drama", pagina:2}) → "?pagina=2&genero=drama"', () => {
  expect(escreverEstado({ ...padroes, genero: 'drama', pagina: 2 })).toBe('?pagina=2&genero=drama');
});

test('lerEstado lê valores e descarta inválidos', () => {
  const e = lerEstado('?pagina=3&tamanho=20&ordenarPor=ano&ordem=asc&titulo=matrix&tipo=filme&anoMin=1999');
  expect(e).toMatchObject({ pagina: 3, tamanho: 20, ordenarPor: 'ano', ordem: 'asc', titulo: 'matrix', tipo: 'filme', anoMin: '1999' });
  expect(lerEstado('?pagina=-1&tamanho=999&ordenarPor=x&ordem=y&tipo=zzz&anoMin=abc')).toEqual(padroes);
});
