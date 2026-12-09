const { parseListQuery } = require('../src/validation/dominio');
const { parseTituloInput } = require('../src/validation/titulo');

const campos = (r) => r.campos.map((c) => c.campo);
const anoMax = () => new Date().getFullYear() + 5;
const corpo = (o = {}) => ({ titulo: 'Duna', tipo: 'filme', genero: 'ficcao_cientifica', ano: 2021, avaliacao: 5, situacao: 'assistido', ...o });

describe('parseListQuery', () => {
  test('query vazia → padrões', () => {
    expect(parseListQuery({})).toEqual({ ok: true, value: { pagina: 1, tamanho: 10, ordenarPor: 'criado_em', ordem: 'desc', filtros: {} } });
  });
  test('tamanho=51 → erro "tamanho"', () => {
    const r = parseListQuery({ tamanho: '51' });
    expect(r.ok).toBe(false);
    expect(campos(r)).toEqual(['tamanho']);
    expect(typeof r.campos[0].mensagem).toBe('string');
  });
  test('tamanho=0 e pagina=0 → erros', () => {
    expect(campos(parseListQuery({ tamanho: '0', pagina: '0' })).sort()).toEqual(['pagina', 'tamanho']);
  });
  test('ordenarPor=senha → erro', () => expect(campos(parseListQuery({ ordenarPor: 'senha' }))).toEqual(['ordenarPor']));
  test('ordem=up → erro', () => expect(campos(parseListQuery({ ordem: 'up' }))).toEqual(['ordem']));
  test('genero=xyz → erro', () => expect(campos(parseListQuery({ genero: 'xyz' }))).toEqual(['genero']));
  test('anoMin=2020&anoMax=2010 → erro "anoMin"', () => {
    expect(campos(parseListQuery({ anoMin: '2020', anoMax: '2010' }))).toEqual(['anoMin']);
  });
  test('anoMin fora do intervalo → erro', () => {
    expect(campos(parseListQuery({ anoMin: '1887' }))).toEqual(['anoMin']);
    expect(campos(parseListQuery({ anoMax: String(anoMax() + 1) }))).toEqual(['anoMax']);
  });
  test('titulo "  duna  " → "duna"; vazio é ignorado', () => {
    expect(parseListQuery({ titulo: '  duna  ' }).value.filtros).toEqual({ titulo: 'duna' });
    expect(parseListQuery({ titulo: '   ', tipo: '' }).value.filtros).toEqual({});
  });
  test('filtros válidos e chaves desconhecidas ignoradas', () => {
    const r = parseListQuery({ tipo: 'serie', situacao: 'assistindo', anoMin: '2000', anoMax: '2010', foo: 'x', pagina: '3', ordem: 'asc' });
    expect(r.value).toEqual({ pagina: 3, tamanho: 10, ordenarPor: 'criado_em', ordem: 'asc', filtros: { tipo: 'serie', situacao: 'assistindo', anoMin: 2000, anoMax: 2010 } });
  });
  test('parâmetro repetido (array) → erro, sem exceção', () => {
    expect(campos(parseListQuery({ tamanho: ['1', '2'] }))).toEqual(['tamanho']);
  });
});

describe('parseTituloInput', () => {
  test('corpo válido → 6 campos; avaliacao ausente → null', () => {
    expect(parseTituloInput(corpo())).toEqual({ ok: true, value: corpo() });
    const { avaliacao, ...sem } = corpo();
    expect(parseTituloInput(sem).value.avaliacao).toBeNull();
    expect(parseTituloInput(corpo({ avaliacao: null })).value.avaliacao).toBeNull();
  });
  test('titulo é aparado; só espaços ou 201 chars → erro', () => {
    expect(parseTituloInput(corpo({ titulo: '  Duna ' })).value.titulo).toBe('Duna');
    expect(campos(parseTituloInput(corpo({ titulo: '   ' })))).toEqual(['titulo']);
    expect(campos(parseTituloInput(corpo({ titulo: 'a'.repeat(201) })))).toEqual(['titulo']);
    expect(parseTituloInput(corpo({ titulo: 'a'.repeat(200) })).ok).toBe(true);
  });
  test('ano 1887 e atual+6 → erro; limites aceitos', () => {
    expect(campos(parseTituloInput(corpo({ ano: 1887 })))).toEqual(['ano']);
    expect(campos(parseTituloInput(corpo({ ano: anoMax() + 1 })))).toEqual(['ano']);
    expect(parseTituloInput(corpo({ ano: 1888 })).ok).toBe(true);
    expect(parseTituloInput(corpo({ ano: anoMax() })).ok).toBe(true);
    expect(campos(parseTituloInput(corpo({ ano: '2020' })))).toEqual(['ano']);
  });
  test('avaliacao 0, 6 e 3.5 → erro', () => {
    for (const a of [0, 6, 3.5]) expect(campos(parseTituloInput(corpo({ avaliacao: a })))).toEqual(['avaliacao']);
  });
  test('obrigatórios ausentes e domínio inválido', () => {
    expect(campos(parseTituloInput({})).sort()).toEqual(['ano', 'genero', 'situacao', 'tipo', 'titulo']);
    expect(campos(parseTituloInput(corpo({ tipo: 'x' })))).toEqual(['tipo']);
  });
  test('corpo não objeto → erro', () => {
    expect(parseTituloInput(null).ok).toBe(false);
    expect(parseTituloInput('x').ok).toBe(false);
  });
  test('id, user_id, criado_em são descartados', () => {
    const v = parseTituloInput(corpo({ id: 'x', user_id: 'y', criado_em: 'z' })).value;
    expect(Object.keys(v).sort()).toEqual(['ano', 'avaliacao', 'genero', 'situacao', 'tipo', 'titulo']);
  });
});
