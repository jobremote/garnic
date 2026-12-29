import { and, asc, eq, isNull, or } from 'drizzle-orm';
import type { Db } from '@/lib/db/connect';
import { games, retrospectives, shelfEntries } from '@/lib/db/schema';
import { coverUrl, type IgdbGame } from '@/lib/igdb/igdb';
import { topSortOrder } from '@/lib/shelf/order';
import { addToShelf } from '@/lib/shelf/shelf';
import { bannerFor, isComplete, MAX_HOURS, RETRO_BANNER_UNTIL, RETRO_YEAR, type RetroBanner, type RetroGame } from './rules';

/**
 * Banco da retrospectiva. **Nada aqui gera atividade no feed** (decisão de 29/12/2026): os jogos entram e são
 * completados como no cadastro rápido.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface Retro {
  games: RetroGame[];
  ranked: string[];
}

async function readRow(db: Db, userId: string) {
  const [row] = await db
    .select()
    .from(retrospectives)
    .where(and(eq(retrospectives.userId, userId), eq(retrospectives.year, RETRO_YEAR)))
    .limit(1);
  return { ranked: row?.rankedEntryIds ?? [], excluded: row?.excludedEntryIds ?? [] };
}

async function writeRow(db: Db, userId: string, values: { rankedEntryIds?: string[]; excludedEntryIds?: string[] }, now: Date) {
  await db
    .insert(retrospectives)
    .values({ userId, year: RETRO_YEAR, updatedAt: now, ...values })
    .onConflictDoUpdate({ target: [retrospectives.userId, retrospectives.year], set: { ...values, updatedAt: now } });
}

const toHours = (minutes: number | null) => (minutes === null ? null : Math.max(1, Math.round(minutes / 60)));

/** Os Zerados que podem entrar: data em 2026 ou ainda sem data, menos os que a pessoa tirou. */
async function eligible(db: Db, userId: string) {
  return db
    .select({ entry: shelfEntries, game: { igdbId: games.igdbId, name: games.name, coverImageId: games.coverImageId } })
    .from(shelfEntries)
    .innerJoin(games, eq(games.id, shelfEntries.gameId))
    .where(
      and(eq(shelfEntries.userId, userId), eq(shelfEntries.status, 'zerado'), or(isNull(shelfEntries.endedYear), eq(shelfEntries.endedYear, RETRO_YEAR))),
    )
    .orderBy(asc(shelfEntries.sortOrder), asc(games.name));
}

type Row = Awaited<ReturnType<typeof eligible>>[number];

const toGame = ({ entry, game }: Row): RetroGame => ({
  entryId: entry.id,
  igdbId: game.igdbId,
  name: game.name,
  coverUrl: coverUrl(game.coverImageId, 'cover_big'),
  month: entry.endedYear === RETRO_YEAR ? entry.endedMonth : null,
  rating: entry.rating,
  hours: toHours(entry.playMinutes),
});

export async function getRetro(db: Db, userId: string): Promise<Retro> {
  const [rows, row] = await Promise.all([eligible(db, userId), readRow(db, userId)]);
  const out = new Set(row.excluded);
  return { games: rows.filter(({ entry }) => !out.has(entry.id)).map(toGame), ranked: row.ranked };
}

/** O banner da pessoa, enquanto está no prazo. */
export async function getRetroBanner(db: Db, userId: string, now = new Date()): Promise<RetroBanner | undefined> {
  if (now >= RETRO_BANNER_UNTIL) return undefined;
  const retro = await getRetro(db, userId);
  return bannerFor(retro.games, retro.ranked);
}

/** Tira o jogo da retrospectiva. A entrada continua na Game Shelf. */
export async function excludeFromRetro(db: Db, userId: string, entryId: string, now = new Date()): Promise<boolean> {
  if (!UUID.test(entryId)) return false;
  const row = await readRow(db, userId);
  await writeRow(db, userId, { excludedEntryIds: [...new Set([...row.excluded, entryId])], rankedEntryIds: row.ranked.filter((id) => id !== entryId) }, now);
  return true;
}

export type PickResult = { ok: true; game: RetroGame } | { ok: false; error: 'other-year'; year: number };

/**
 * A pessoa escolheu um jogo na busca: ele fica em Zerado (entra ou muda de coluna) e volta para a retrospectiva.
 * Jogo já registrado como zerado em outro ano não é alterado.
 */
export async function pickForRetro(db: Db, userId: string, game: IgdbGame, now = new Date()): Promise<PickResult> {
  const added = await addToShelf(db, userId, game, 'zerado', now, { activity: false });
  if (!added.ok) throw new Error(added.error);
  const mine = and(eq(shelfEntries.id, added.entryId), eq(shelfEntries.userId, userId));
  const [current] = await db.select().from(shelfEntries).where(mine).limit(1);
  if (added.alreadyOnShelf) {
    if (current.status === 'zerado' && current.endedYear !== null && current.endedYear !== RETRO_YEAR) {
      return { ok: false, error: 'other-year', year: current.endedYear };
    }
    if (current.status !== 'zerado') {
      await db.update(shelfEntries).set({ status: 'zerado', statusChangedAt: now, sortOrder: topSortOrder(userId, 'zerado') }).where(mine);
    }
  }
  const row = await readRow(db, userId);
  if (row.excluded.includes(added.entryId)) await writeRow(db, userId, { excludedEntryIds: row.excluded.filter((id) => id !== added.entryId) }, now);
  const found = (await eligible(db, userId)).find(({ entry }) => entry.id === added.entryId);
  // Zerado em outro ano que estava em outra coluna: a data antiga sai quando a pessoa escolher o mês.
  if (!found) return { ok: false, error: 'other-year', year: current.endedYear as number };
  return { ok: true, game: toGame(found) };
}

export interface DetailInput {
  month: unknown;
  rating: unknown;
  hours: unknown;
}

export type DetailError = 'not-found' | 'invalid-month' | 'invalid-rating' | 'invalid-hours' | 'end-before-start';

/** Grava mês de 2026, nota e horas (opcional) na entrada. */
export async function saveRetroDetail(db: Db, userId: string, entryId: string, input: DetailInput, now = new Date()): Promise<{ ok: true; game: RetroGame } | { ok: false; error: DetailError }> {
  const { month, rating, hours } = input;
  const lastMonth = lastAllowedMonth(now);
  if (!Number.isInteger(month) || (month as number) < 1 || (month as number) > lastMonth) return { ok: false, error: 'invalid-month' };
  if (!Number.isInteger(rating) || (rating as number) < 1 || (rating as number) > 5) return { ok: false, error: 'invalid-rating' };
  if (hours !== null && (!Number.isInteger(hours) || (hours as number) < 1 || (hours as number) > MAX_HOURS)) return { ok: false, error: 'invalid-hours' };

  const found = UUID.test(entryId) ? (await eligible(db, userId)).find(({ entry }) => entry.id === entryId) : undefined;
  if (!found) return { ok: false, error: 'not-found' };
  const { startedMonth, startedYear, playMinutes } = found.entry;
  if (startedYear !== null && startedMonth !== null && startedYear * 12 + startedMonth > RETRO_YEAR * 12 + (month as number)) {
    return { ok: false, error: 'end-before-start' };
  }
  // O tempo só é regravado se a pessoa mudou as horas: 30h30 não vira 31h por passar pela tela.
  const minutes = hours === toHours(playMinutes) ? playMinutes : hours === null ? null : (hours as number) * 60;
  await db
    .update(shelfEntries)
    .set({ endedMonth: month as number, endedYear: RETRO_YEAR, rating: rating as number, playMinutes: minutes })
    .where(and(eq(shelfEntries.id, entryId), eq(shelfEntries.userId, userId)));
  return { ok: true, game: toGame({ game: found.game, entry: { ...found.entry, endedMonth: month as number, endedYear: RETRO_YEAR, rating: rating as number, playMinutes: minutes } }) };
}

/** Último mês de 2026 que já chegou (datas futuras não são aceitas, como na Game Shelf). */
export function lastAllowedMonth(now: Date): number {
  if (now.getUTCFullYear() > RETRO_YEAR) return 12;
  return now.getUTCFullYear() < RETRO_YEAR ? 0 : now.getUTCMonth() + 1;
}

/** Guarda a ordem escolhida. Só entram jogos da própria pessoa, completos e sem repetição. */
export async function saveRanking(db: Db, userId: string, ids: unknown, now = new Date()): Promise<boolean> {
  if (!Array.isArray(ids) || ids.length === 0 || new Set(ids).size !== ids.length) return false;
  const { games: mine } = await getRetro(db, userId);
  const complete = new Set(mine.filter(isComplete).map((game) => game.entryId));
  if (!ids.every((id) => typeof id === 'string' && complete.has(id))) return false;
  await writeRow(db, userId, { rankedEntryIds: ids as string[] }, now);
  return true;
}
