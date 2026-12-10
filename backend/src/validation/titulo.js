const { z } = require('zod');
const { TIPOS, GENEROS, SITUACOES, ANO_MIN, anoMax, msgAno, resultado } = require('./dominio');

const obrigatorio = (valores, nome) => z.enum(valores, { error: `${nome} inválido(a) ou ausente` });

function parseTituloInput(body) {
  const ano = anoMax();
  const schema = z.object({
    titulo: z
      .string({ error: 'Título é obrigatório' })
      .trim()
      .min(1, { error: 'Título é obrigatório' })
      .max(200, { error: 'Título deve ter no máximo 200 caracteres' }),
    tipo: obrigatorio(TIPOS, 'Tipo'),
    genero: obrigatorio(GENEROS, 'Gênero'),
    ano: z.number({ error: msgAno() }).int({ error: msgAno() }).min(ANO_MIN, { error: msgAno() }).max(ano, { error: msgAno() }),
    avaliacao: z
      .number({ error: 'Avaliação deve ser um inteiro de 1 a 5' })
      .int({ error: 'Avaliação deve ser um inteiro de 1 a 5' })
      .min(1, { error: 'Avaliação deve ser um inteiro de 1 a 5' })
      .max(5, { error: 'Avaliação deve ser um inteiro de 1 a 5' })
      .nullish()
      .transform((v) => v ?? null),
    situacao: obrigatorio(SITUACOES, 'Situação'),
  });
  return resultado(schema, body);
}

module.exports = { parseTituloInput };
