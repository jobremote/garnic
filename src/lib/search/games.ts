import { inArray } from 'drizzle-orm';
import type { Db } from '@/lib/db/connect';
import { games } from '@/lib/db/schema';
import { gamePath } from '@/lib/game/path';
import { coverUrl, SEARCH_CANDIDATES, type IgdbClient } from '@/lib/igdb/igdb';
import { saveGame } from '@/lib/shelf/shelf';
import { resultDetail } from '@/lib/shelf/result-detail';

/** Jogos na busca da barra: a mesma busca do Game Shelf, por relevância (decisão de 03/12/2026). */

export interface GameMatch {
  igdbId: number;
  name: string;
  detail: string;
  coverUrl?: string;
  /** Página do jogo, quando ele já está no Garnic. Sem ela, o jogo é guardado ao clicar (`openGame`). */
  href?: string;
}

export interface GamesPage {
  games: GameMatch[];
  next: number | null;
}

export async function searchGamesPage(db: Db, igdb: IgdbClient, query: string, options: { limit: number; offset?: number }): Promise<GamesPage> {
  const offset = options.offset ?? 0;
  const found = await igdb.searchGames(query, SEARCH_CANDIDATES);
  const slice = found.slice(offset, offset + options.limit);
  const saved = slice.length
    ? await db.select({ igdbId: games.igdbId, slug: games.slug }).from(games).where(inArray(games.igdbId, slice.map((game) => game.igdbId)))
    : [];
  const local = new Map(saved.map((game) => [game.igdbId, gamePath(game)]));
  return {
    games: slice.map((game) => ({ igdbId: game.igdbId, name: game.name, detail: resultDetail(game), coverUrl: coverUrl(game.coverImageId, 'cover_small'), href: local.get(game.igdbId) })),
    next: found.length > offset + options.limit ? offset + options.limit : null,
  };
}

/**
 * Endereço da página de um resultado. Jogo que ainda não está no Garnic é guardado agora, com os dados buscados no IGDB
 * pelo servidor (nunca os que o navegador mandou). `null` se o jogo não existe no IGDB.
 */
export async function openGame(db: Db, igdb: IgdbClient, igdbId: number): Promise<string | null> {
  const [existing] = await db.select({ igdbId: games.igdbId, slug: games.slug }).from(games).where(inArray(games.igdbId, [igdbId])).limit(1);
  if (existing) return gamePath(existing);
  const found = await igdb.getGame(igdbId);
  return found ? gamePath(await saveGame(db, found)) : null;
}
