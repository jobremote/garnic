import { and, asc, desc, isNotNull, or, sql, type AnyColumn } from 'drizzle-orm';
import type { Db } from '@/lib/db/connect';
import { follows, shelfEntries, users } from '@/lib/db/schema';
import { cleanQuery, SEARCH_MIN_LETTERS } from './limits';

/** Busca de pessoas por nome e @usuário (`01_produto/regras-de-negocio/feed.md`, "Busca na barra"). */

export interface PersonMatch {
  id: string;
  name: string;
  username: string;
  avatarKey: string | null;
  /** Quem busca já segue essa pessoa. */
  following: boolean;
}

export interface PeoplePage {
  people: PersonMatch[];
  /** Posição da próxima carga, ou `null` se acabou. */
  next: number | null;
}

// Acentos do português (e vizinhos) tirados no próprio banco, sem depender de extensão.
const ACCENTED = 'áàâãäåéèêëíìîïóòôõöúùûüçñýÿ';
const PLAIN = 'aaaaaaeeeeiiiiooooouuuucnyy';

/** Sem acentos e sem maiúsculas, do mesmo jeito no texto digitado e na coluna. */
export const foldText = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const folded = (column: AnyColumn) => sql<string>`translate(lower(${column}), ${ACCENTED}, ${PLAIN})`;
const escapeLike = (text: string) => text.replace(/[\\%_]/g, '\\$&');

/**
 * Contas validadas cujo nome ou @usuário contém o texto (a própria conta aparece). Ordem: @usuário igual, depois nome
 * ou @usuário que começam com o texto, depois os demais; no empate, quem tem mais jogos no Game Shelf e então o nome.
 */
export async function searchPeople(db: Db, viewerId: string, query: string, options: { limit: number; offset?: number }): Promise<PeoplePage> {
  const text = cleanQuery(query);
  const byHandle = text.startsWith('@');
  const wanted = foldText(byHandle ? text.slice(1) : text);
  if (wanted.length < SEARCH_MIN_LETTERS) return { people: [], next: null };
  const offset = options.offset ?? 0;
  const inside = `%${escapeLike(wanted)}%`;
  const start = `${escapeLike(wanted)}%`;
  const name = folded(users.name);
  const username = folded(users.username);

  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      username: users.username,
      avatarKey: users.avatarKey,
      following: sql<boolean>`exists (select 1 from ${follows} where ${follows.followerId} = ${viewerId} and ${follows.followeeId} = ${users.id})`,
    })
    .from(users)
    .where(and(isNotNull(users.emailVerifiedAt), byHandle ? sql`${username} like ${inside}` : or(sql`${name} like ${inside}`, sql`${username} like ${inside}`)))
    .orderBy(
      asc(sql`case when ${username} = ${wanted} then 0 when ${username} like ${start} or ${name} like ${start} then 1 else 2 end`),
      desc(sql`(select count(*) from ${shelfEntries} where ${shelfEntries.userId} = ${users.id})`),
      asc(name),
      asc(users.id),
    )
    .limit(options.limit + 1)
    .offset(offset);

  const more = rows.length > options.limit;
  return { people: rows.slice(0, options.limit).map((row) => ({ ...row, following: Boolean(row.following) })), next: more ? offset + options.limit : null };
}
