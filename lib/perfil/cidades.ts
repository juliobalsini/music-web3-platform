// Sugestões de cidade (#459): a pessoa digita 3 letras e toca na sugestão, sem escrever "Cidade, País" à mão.
// Lista curta e estática (sem serviço externo); quem não achar a sua continua podendo digitar livremente.

export const CIDADES = [
  "São Paulo, Brasil", "Rio de Janeiro, Brasil", "Belo Horizonte, Brasil", "Brasília, Brasil", "Salvador, Brasil",
  "Fortaleza, Brasil", "Recife, Brasil", "Porto Alegre, Brasil", "Curitiba, Brasil", "Belém, Brasil", "Manaus, Brasil",
  "Goiânia, Brasil", "Florianópolis, Brasil", "Vitória, Brasil", "Natal, Brasil", "São Luís, Brasil", "Campinas, Brasil",
  "Santos, Brasil", "Olinda, Brasil", "Lisboa, Portugal", "Porto, Portugal", "Luanda, Angola", "Maputo, Moçambique",
  "Praia, Cabo Verde", "Buenos Aires, Argentina", "Montevidéu, Uruguai", "Santiago, Chile", "Lima, Peru",
  "Bogotá, Colômbia", "Medellín, Colômbia", "Cidade do México, México", "Havana, Cuba", "Kingston, Jamaica",
  "Nova York, Estados Unidos", "Los Angeles, Estados Unidos", "Miami, Estados Unidos", "Chicago, Estados Unidos",
  "Nashville, Estados Unidos", "Toronto, Canadá", "Londres, Reino Unido", "Manchester, Reino Unido", "Dublin, Irlanda",
  "Paris, França", "Berlim, Alemanha", "Madri, Espanha", "Barcelona, Espanha", "Roma, Itália", "Milão, Itália",
  "Amsterdã, Países Baixos", "Estocolmo, Suécia", "Lagos, Nigéria", "Acra, Gana", "Joanesburgo, África do Sul",
  "Tóquio, Japão", "Seul, Coreia do Sul", "Mumbai, Índia", "Sydney, Austrália",
] as const;

const semAcento = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("pt-BR");

/** Até `max` cidades cujo nome começa (ou contém uma palavra que começa) com o texto; exige 3 letras. */
export function sugerirCidades(texto: string, max = 5): string[] {
  const q = semAcento(texto.trim());
  if (q.length < 3) return [];
  const c = (CIDADES as readonly string[]).filter((x) => semAcento(x).split(/[\s,]+/).some((p) => p.startsWith(q)) || semAcento(x).startsWith(q));
  return c.sort((a, b) => Number(semAcento(b).startsWith(q)) - Number(semAcento(a).startsWith(q))).slice(0, max);
}
