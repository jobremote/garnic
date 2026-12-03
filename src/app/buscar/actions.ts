'use server';

import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth/current-user';
import { getDb } from '@/lib/db';
import { getIgdbClient } from '@/lib/igdb/igdb';
import { mediaUrl } from '@/lib/profile/images';
import { openGame, searchGamesPage, type GamesPage } from '@/lib/search/games';
import { cleanQuery, PREVIEW_SIZE, RESULTS_PAGE, SEARCH_MIN_LETTERS } from '@/lib/search/limits';
import { searchPeople, type PersonMatch } from '@/lib/search/people';

export interface PersonResult {
  id: string;
  name: string;
  username: string;
  avatarUrl?: string;
  following: boolean;
  /** É a própria conta: sem botão Seguir. */
  self: boolean;
}

export interface PeopleResults {
  people: PersonResult[];
  next: number | null;
}

export type SearchResult =
  | { ok: true; people: PeopleResults; /** `null`: a busca de jogos falhou (as pessoas continuam aparecendo). */ games: GamesPage | null }
  | { ok: false };

async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect('/entrar');
  return user;
}

const logIgdb = (error: unknown) => console.error('IGDB (busca):', error instanceof Error ? error.message : error);
const isOffset = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
const readQuery = (value: unknown) => (typeof value === 'string' && cleanQuery(value).length >= SEARCH_MIN_LETTERS ? cleanQuery(value) : null);

const toPerson = (viewerId: string) => (person: PersonMatch): PersonResult => ({
  id: person.id,
  name: person.name,
  username: person.username,
  avatarUrl: mediaUrl(person.avatarKey),
  following: person.following,
  self: person.id === viewerId,
});

async function peopleResults(viewerId: string, query: string, limit: number, offset = 0): Promise<PeopleResults> {
  const page = await searchPeople(await getDb(), viewerId, query, { limit, offset });
  return { people: page.people.map(toPerson(viewerId)), next: page.next };
}

/** Pessoas e jogos para o texto: `preview` traz a lista suspensa; `page`, a primeira carga de `/buscar`. */
export async function searchAction(query: unknown, size: unknown): Promise<SearchResult> {
  const user = await requireUser();
  const text = readQuery(query);
  if (!text) return { ok: false };
  const limit = size === 'page' ? RESULTS_PAGE : PREVIEW_SIZE;
  try {
    const [people, games] = await Promise.all([
      peopleResults(user.id, text, limit),
      getDb()
        .then((db) => searchGamesPage(db, getIgdbClient(), text, { limit }))
        .catch((error: unknown) => {
          logIgdb(error);
          return null;
        }),
    ]);
    return { ok: true, people, games };
  } catch (error) {
    console.error('Busca:', error instanceof Error ? error.message : error);
    return { ok: false };
  }
}

export async function morePeopleAction(query: unknown, offset: unknown): Promise<({ ok: true } & PeopleResults) | { ok: false }> {
  const user = await requireUser();
  const text = readQuery(query);
  if (!text || !isOffset(offset)) return { ok: false };
  return { ok: true, ...(await peopleResults(user.id, text, RESULTS_PAGE, offset)) };
}

export async function moreGamesAction(query: unknown, offset: unknown): Promise<({ ok: true } & GamesPage) | { ok: false }> {
  await requireUser();
  const text = readQuery(query);
  if (!text || !isOffset(offset)) return { ok: false };
  try {
    return { ok: true, ...(await searchGamesPage(await getDb(), getIgdbClient(), text, { limit: RESULTS_PAGE, offset })) };
  } catch (error) {
    logIgdb(error);
    return { ok: false };
  }
}

/** Clique num jogo que ainda não está no Garnic: guarda e devolve o endereço da página. */
export async function openGameAction(igdbId: unknown): Promise<{ ok: true; href: string } | { ok: false }> {
  await requireUser();
  if (typeof igdbId !== 'number' || !Number.isSafeInteger(igdbId) || igdbId <= 0) return { ok: false };
  try {
    const href = await openGame(await getDb(), getIgdbClient(), igdbId);
    return href ? { ok: true, href } : { ok: false };
  } catch (error) {
    logIgdb(error);
    return { ok: false };
  }
}
