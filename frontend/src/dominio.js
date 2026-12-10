// Espelha backend/src/validation/dominio.js.
export const TIPOS = ['filme', 'serie'];
export const GENEROS = ['acao', 'animacao', 'aventura', 'comedia', 'documentario', 'drama', 'fantasia', 'ficcao_cientifica', 'romance', 'suspense', 'terror', 'outro'];
export const SITUACOES = ['nao_assistido', 'assistindo', 'assistido'];
export const ORDENAVEIS = ['titulo', 'ano', 'avaliacao', 'criado_em'];

export const ROTULOS = {
  filme: 'Filme', serie: 'Série',
  acao: 'Ação', animacao: 'Animação', aventura: 'Aventura', comedia: 'Comédia', documentario: 'Documentário',
  drama: 'Drama', fantasia: 'Fantasia', ficcao_cientifica: 'Ficção científica', romance: 'Romance',
  suspense: 'Suspense', terror: 'Terror', outro: 'Outro',
  nao_assistido: 'Não assistido', assistindo: 'Assistindo', assistido: 'Assistido',
  titulo: 'Título', ano: 'Ano', avaliacao: 'Avaliação', criado_em: 'Adicionado em',
};

export const ANO_MIN = 1888;
export const anoMaximo = () => new Date().getFullYear() + 5;
