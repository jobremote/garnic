/** Limites da busca na barra (decisões de 03/12/2026). Serve ao servidor e ao navegador. */
export const SEARCH_MIN_LETTERS = 2;
/** Resultados por seção na prévia (lista suspensa). */
export const PREVIEW_SIZE = 5;
/** Resultados por seção na página `/buscar`, a cada carga. */
export const RESULTS_PAGE = 20;
/** Maior texto aceito. */
export const SEARCH_MAX_LENGTH = 100;

/** Texto como a busca o usa: sem espaços nas pontas e sem passar do tamanho máximo. */
export const cleanQuery = (text: string) => text.trim().slice(0, SEARCH_MAX_LENGTH).trim();

export const searchPath = (query: string) => `/buscar?q=${encodeURIComponent(cleanQuery(query))}`;
