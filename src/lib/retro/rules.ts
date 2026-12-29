/** Regras puras da retrospectiva, usadas no servidor e na tela (`01_produto/regras-de-negocio/retrospectiva.md`). */

export const RETRO_YEAR = 2026;
/** O banner fica no perfil até o fim de 31/01/2027, no horário de Brasília. */
export const RETRO_BANNER_UNTIL = new Date('2027-02-01T03:00:00.000Z');
export const TOP_SIZE = 5;
export const MAX_DUELS = 3;
export const MAX_HOURS = 9999;

/** Top 5 com 5 ou mais jogos; com menos, Top 3 (ou os que houver). */
export const topSize = (count: number) => (count >= TOP_SIZE ? TOP_SIZE : Math.min(3, count));

export interface RetroGame {
  entryId: string;
  igdbId: number;
  name: string;
  coverUrl?: string;
  /** Mês de 2026 em que zerou. */
  month: number | null;
  rating: number | null;
  /** Horas inteiras, só para exibir e editar. */
  hours: number | null;
}

export const isComplete = (game: RetroGame) => game.month !== null && game.rating !== null;

/** Ordem sugerida: a salva primeiro; o resto por nota, depois pelo mês mais recente, depois pelo nome. */
export function suggestOrder(games: RetroGame[], saved: string[] = []): string[] {
  const byId = new Map(games.map((game) => [game.entryId, game]));
  const kept = saved.filter((id) => byId.has(id));
  const rest = games
    .filter((game) => !kept.includes(game.entryId))
    .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || (b.month ?? 0) - (a.month ?? 0) || a.name.localeCompare(b.name, 'pt-BR'));
  // Jogo novo depois de uma ordem salva entra no fim: a escolha da pessoa vale mais que a nota.
  return [...kept, ...rest.map((game) => game.entryId)];
}

/** Move um item para outra posição da lista. */
export function moveTo(ids: string[], id: string, index: number): string[] {
  const from = ids.indexOf(id);
  const to = Math.max(0, Math.min(ids.length - 1, index));
  if (from < 0 || from === to) return ids;
  const next = ids.filter((item) => item !== id);
  next.splice(to, 0, id);
  return next;
}

/** Duelos de desempate: vizinhos com a mesma nota que disputam lugar no top, no máximo três. */
export function duelPairs(order: string[], games: RetroGame[]): [string, string][] {
  const rating = new Map(games.map((game) => [game.entryId, game.rating]));
  const pairs: [string, string][] = [];
  for (let index = 0; index < Math.min(topSize(order.length), order.length - 1) && pairs.length < MAX_DUELS; index += 1) {
    if (rating.get(order[index]) === rating.get(order[index + 1])) pairs.push([order[index], order[index + 1]]);
  }
  return pairs;
}

/** O vencedor do duelo passa à frente do outro. */
export function applyDuel(order: string[], winner: string, loser: string): string[] {
  return order.indexOf(winner) > order.indexOf(loser) ? moveTo(order, winner, order.indexOf(loser)) : order;
}

export function retroStats(games: RetroGame[]) {
  const hours = games.reduce((sum, game) => sum + (game.hours ?? 0), 0);
  const rated = games.filter((game) => game.rating !== null);
  const average = rated.length === 0 ? null : rated.reduce((sum, game) => sum + (game.rating ?? 0), 0) / rated.length;
  return { count: games.length, hours, average: average === null ? null : average.toFixed(1).replace('.', ',') };
}

export type RetroBanner = { kind: 'ready'; count: number } | { kind: 'empty' } | { kind: 'invite'; complete: number; missing: number };

export function bannerFor(games: RetroGame[], ranked: string[]): RetroBanner {
  const complete = games.filter(isComplete);
  const ids = new Set(complete.map((game) => game.entryId));
  if (ranked.some((id) => ids.has(id))) return { kind: 'ready', count: complete.length };
  if (games.length === 0) return { kind: 'empty' };
  return { kind: 'invite', complete: complete.length, missing: games.length - complete.length };
}
