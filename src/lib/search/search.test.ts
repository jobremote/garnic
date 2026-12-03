import { eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { registerUser } from '@/lib/auth/users';
import type { Db } from '@/lib/db/connect';
import { games, users } from '@/lib/db/schema';
import { followUser } from '@/lib/feed/follows';
import type { IgdbClient, IgdbGame } from '@/lib/igdb/igdb';
import { addToShelf, saveGame } from '@/lib/shelf/shelf';
import { createTestDb, validSignup } from '@/test/db';
import { openGame, searchGamesPage } from './games';
import { searchPeople } from './people';

const T0 = new Date('2026-12-03T12:00:00.000Z');
const game = (igdbId: number, name = `Jogo ${igdbId}`): IgdbGame => ({ igdbId, name, slug: `jogo-${igdbId}`, coverImageId: `co${igdbId}`, releasedAt: new Date('2020-01-01T00:00:00.000Z'), platforms: ['PC'] });

let db: Db;
beforeAll(async () => {
  db = await createTestDb();
});

async function person(name: string, username: string, { verified = true } = {}) {
  const result = await registerUser(db, { ...validSignup, name, username, email: `${username}@exemplo.com` }, T0);
  if (!result.ok) throw new Error(JSON.stringify(result));
  if (verified) await db.update(users).set({ emailVerifiedAt: T0 }).where(eq(users.id, result.user.id));
  return result.user.id;
}

describe('busca de pessoas', () => {
  it('acha por nome e @usuário sem acento nem maiúscula, só contas validadas, com a própria conta', async () => {
    const me = await person('João Péricles', 'quemperic');
    const other = await person('Ana Lima', 'pericardio');
    await person('Péricles Fantasma', 'naovalidada', { verified: false });
    await followUser(db, me, other);

    const found = await searchPeople(db, me, 'PERIC', { limit: 10 });
    expect(found.people.map((p) => [p.username, p.following])).toEqual([
      ['pericardio', true],
      ['quemperic', false],
    ]);
    expect((await searchPeople(db, me, 'pericles', { limit: 10 })).people.map((p) => p.id)).toEqual([me]);
  });

  it('com @ procura só no @usuário', async () => {
    const me = await person('Zuleide Arroba', 'semelhanca');
    await person('Outra Conta', 'zuleide99');
    expect((await searchPeople(db, me, '@zuleide', { limit: 10 })).people.map((p) => p.username)).toEqual(['zuleide99']);
  });

  it('exige 2 letras e trata % e _ como texto', async () => {
    const me = await person('Curinga Silva', 'curinga1');
    expect((await searchPeople(db, me, 'c', { limit: 10 })).people).toEqual([]);
    expect((await searchPeople(db, me, '%%', { limit: 10 })).people).toEqual([]);
    expect((await searchPeople(db, me, '@a', { limit: 10 })).people).toEqual([]);
  });

  it('@usuário igual vem primeiro, depois quem começa com o texto, depois quem tem mais jogos', async () => {
    const meio = await person('Super Kazoo', 'superkz');
    const comeco = await person('Kazoo Pouco', 'kzpouco');
    const comJogos = await person('Kazoo Muito', 'kzmuito');
    const igual = await person('Alguém Qualquer', 'kazoo');
    await addToShelf(db, comJogos, game(501), 'jogando');
    const found = await searchPeople(db, meio, 'kazoo', { limit: 10 });
    expect(found.people.map((p) => p.id)).toEqual([igual, comJogos, comeco, meio]);
  });

  it('carrega por partes', async () => {
    const me = await person('Lote Um', 'loteum');
    await person('Lote Dois', 'lotedois');
    await person('Lote Três', 'lotetres');
    const first = await searchPeople(db, me, 'lote', { limit: 2 });
    expect(first.people).toHaveLength(2);
    expect(first.next).toBe(2);
    const rest = await searchPeople(db, me, 'lote', { limit: 2, offset: first.next! });
    expect(rest.people).toHaveLength(1);
    expect(rest.next).toBeNull();
    expect(new Set([...first.people, ...rest.people].map((p) => p.id)).size).toBe(3);
  });
});

const fakeIgdb = (over: Partial<IgdbClient>) => over as IgdbClient;

describe('busca de jogos', () => {
  it('traz a página pedida e só dá endereço a quem já está no Garnic', async () => {
    await saveGame(db, game(601));
    const searchGames = vi.fn().mockResolvedValue([game(601), game(602), game(603)]);
    const first = await searchGamesPage(db, fakeIgdb({ searchGames }), 'jogo', { limit: 2 });
    expect(first.games.map((g) => [g.igdbId, g.href])).toEqual([
      [601, '/jogo/jogo-601'],
      [602, undefined],
    ]);
    expect(first.games[0].detail).toBe('2020 · PC');
    expect(first.next).toBe(2);
    const rest = await searchGamesPage(db, fakeIgdb({ searchGames }), 'jogo', { limit: 2, offset: 2 });
    expect(rest.games.map((g) => g.igdbId)).toEqual([603]);
    expect(rest.next).toBeNull();
  });

  it('abrir um jogo de fora guarda com os dados do IGDB; abrir de novo não consulta o IGDB', async () => {
    const getGame = vi.fn().mockResolvedValue(game(700, 'Novo'));
    expect(await openGame(db, fakeIgdb({ getGame }), 700)).toBe('/jogo/jogo-700');
    const [row] = await db.select().from(games).where(eq(games.igdbId, 700));
    expect(row.name).toBe('Novo');
    expect(await openGame(db, fakeIgdb({ getGame }), 700)).toBe('/jogo/jogo-700');
    expect(getGame).toHaveBeenCalledTimes(1);
  });

  it('jogo que não existe no IGDB não é guardado', async () => {
    expect(await openGame(db, fakeIgdb({ getGame: vi.fn().mockResolvedValue(null) }), 701)).toBeNull();
    expect(await db.select().from(games).where(eq(games.igdbId, 701))).toEqual([]);
  });
});
