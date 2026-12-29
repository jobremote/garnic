import { eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';
import { registerUser } from '@/lib/auth/users';
import type { Db } from '@/lib/db/connect';
import { shelfActivities, shelfEntries, users } from '@/lib/db/schema';
import type { IgdbGame } from '@/lib/igdb/igdb';
import { addToShelf } from '@/lib/shelf/shelf';
import { createTestDb, validSignup } from '@/test/db';
import { excludeFromRetro, getRetro, pickForRetro, saveRanking, saveRetroDetail } from './retro';
import { applyDuel, bannerFor, duelPairs, moveTo, retroStats, suggestOrder, topSize, type RetroGame } from './rules';

const NOW = new Date('2026-12-29T12:00:00.000Z');

const game = (igdbId: number): IgdbGame => ({ igdbId, name: `Jogo ${igdbId}`, slug: `jogo-${igdbId}`, coverImageId: `co${igdbId}`, releasedAt: null, platforms: ['PC'] });

let db: Db;
beforeAll(async () => {
  db = await createTestDb();
});

let counter = 0;
async function account() {
  counter += 1;
  const result = await registerUser(db, { ...validSignup, username: `retro${counter}`, email: `retro${counter}@email.com` }, NOW);
  if (!result.ok) throw new Error(JSON.stringify(result));
  await db.update(users).set({ emailVerifiedAt: NOW }).where(eq(users.id, result.user.id));
  return result.user.id;
}

async function pick(userId: string, igdbId: number) {
  const result = await pickForRetro(db, userId, game(igdbId), NOW);
  if (!result.ok) throw new Error(result.error);
  return result.game;
}

const card = (entryId: string, rating: number, month = 6, hours: number | null = null): RetroGame => ({ entryId, igdbId: 1, name: entryId, rating, month, hours });

describe('retrospectiva no banco', () => {
  it('escolher um jogo o coloca em Zerado sem gerar atividade, também vindo de outra coluna', async () => {
    const userId = await account();
    await addToShelf(db, userId, game(2), 'jogando', NOW, { activity: false });
    await pick(userId, 1);
    await pick(userId, 2);
    const { games } = await getRetro(db, userId);
    expect(games.map((item) => item.name).sort()).toEqual(['Jogo 1', 'Jogo 2']);
    expect(await db.select().from(shelfActivities).where(eq(shelfActivities.userId, userId))).toHaveLength(0);
  });

  it('grava mês, nota e horas, sem atividade, e guarda a ordem', async () => {
    const userId = await account();
    const { entryId } = await pick(userId, 10);
    expect(await saveRanking(db, userId, [entryId], NOW)).toBe(false); // falta data e nota
    expect(await saveRetroDetail(db, userId, entryId, { month: 5, rating: 4, hours: 30 }, NOW)).toMatchObject({ ok: true, game: { month: 5, rating: 4, hours: 30 } });
    expect(await saveRanking(db, userId, [entryId], NOW)).toBe(true);
    expect((await getRetro(db, userId)).ranked).toEqual([entryId]);
    expect(await db.select().from(shelfActivities).where(eq(shelfActivities.userId, userId))).toHaveLength(0);
  });

  it('não regrava o tempo quando as horas não mudaram', async () => {
    const userId = await account();
    const { entryId } = await pick(userId, 11);
    await db.update(shelfEntries).set({ playMinutes: 30 * 60 + 20 }).where(eq(shelfEntries.id, entryId));
    await saveRetroDetail(db, userId, entryId, { month: 5, rating: 4, hours: 30 }, NOW);
    const [row] = await db.select().from(shelfEntries).where(eq(shelfEntries.id, entryId));
    expect(row.playMinutes).toBe(30 * 60 + 20);
  });

  it('recusa mês, nota e horas inválidos e entrada de outra pessoa', async () => {
    const owner = await account();
    const other = await account();
    const { entryId } = await pick(owner, 12);
    expect(await saveRetroDetail(db, owner, entryId, { month: 13, rating: 4, hours: null }, NOW)).toEqual({ ok: false, error: 'invalid-month' });
    expect(await saveRetroDetail(db, owner, entryId, { month: 1, rating: 0, hours: null }, NOW)).toEqual({ ok: false, error: 'invalid-rating' });
    expect(await saveRetroDetail(db, owner, entryId, { month: 1, rating: 3, hours: -1 }, NOW)).toEqual({ ok: false, error: 'invalid-hours' });
    expect(await saveRetroDetail(db, other, entryId, { month: 1, rating: 3, hours: null }, NOW)).toEqual({ ok: false, error: 'not-found' });
    expect(await saveRanking(db, other, [entryId], NOW)).toBe(false);
  });

  it('tirar mantém o jogo na Game Shelf; escolher de novo traz de volta', async () => {
    const userId = await account();
    const { entryId } = await pick(userId, 13);
    await excludeFromRetro(db, userId, entryId, NOW);
    expect((await getRetro(db, userId)).games).toHaveLength(0);
    expect(await db.select().from(shelfEntries).where(eq(shelfEntries.userId, userId))).toHaveLength(1);
    await pick(userId, 13);
    expect((await getRetro(db, userId)).games).toHaveLength(1);
  });

  it('zerado em outro ano fica de fora e não é alterado', async () => {
    const userId = await account();
    const added = await addToShelf(db, userId, game(14), 'zerado', NOW, { activity: false });
    if (!added.ok) throw new Error(added.error);
    await db.update(shelfEntries).set({ endedMonth: 3, endedYear: 2024 }).where(eq(shelfEntries.id, added.entryId));
    expect((await getRetro(db, userId)).games).toHaveLength(0);
    expect(await pickForRetro(db, userId, game(14), NOW)).toEqual({ ok: false, error: 'other-year', year: 2024 });
  });
});

describe('regras da retrospectiva', () => {
  const games = [card('a', 3), card('b', 4, 2, 10), card('c', 4, 8, 5), card('d', 5)];

  it('sugere a ordem pela nota e respeita a ordem salva', () => {
    expect(suggestOrder(games)).toEqual(['d', 'c', 'b', 'a']);
    expect(suggestOrder(games, ['a', 'b'])).toEqual(['a', 'b', 'd', 'c']);
  });

  it('duelos só entre vizinhos empatados, e o vencedor passa à frente', () => {
    const order = suggestOrder(games);
    expect(duelPairs(order, games)).toEqual([['c', 'b']]);
    expect(applyDuel(order, 'b', 'c')).toEqual(['d', 'b', 'c', 'a']);
    expect(applyDuel(order, 'c', 'b')).toBe(order);
    expect(moveTo(order, 'a', -3)).toEqual(['a', 'd', 'c', 'b']);
  });

  it('Top 5 com cinco ou mais; com menos, Top 3 ou o que houver', () => {
    expect([1, 2, 3, 4, 5, 12].map(topSize)).toEqual([1, 2, 3, 3, 5, 5]);
  });

  it('soma as horas, tira a média e escolhe o banner', () => {
    expect(retroStats(games)).toEqual({ count: 4, hours: 15, average: '4,0' });
    expect(bannerFor([], [])).toEqual({ kind: 'empty' });
    expect(bannerFor([card('a', 3), { ...card('b', 4), month: null }], [])).toEqual({ kind: 'invite', complete: 1, missing: 1 });
    expect(bannerFor(games, ['d'])).toEqual({ kind: 'ready', count: 4 });
  });
});
