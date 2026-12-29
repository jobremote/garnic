'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth/current-user';
import { getDb } from '@/lib/db';
import { getIgdbClient, IgdbError, type IgdbGame } from '@/lib/igdb/igdb';
import { excludeFromRetro, pickForRetro, saveRanking, saveRetroDetail, type DetailError, type DetailInput } from '@/lib/retro/retro';
import type { RetroGame } from '@/lib/retro/rules';

async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect('/entrar');
  return user;
}

/** O banner aparece no perfil e no início. */
const refresh = () => {
  revalidatePath('/perfil/[username]', 'page');
  revalidatePath('/');
};

export type PickGameResult =
  | { ok: true; game: RetroGame }
  | { ok: false; error: 'unavailable' | 'not-configured' | 'not-found' }
  | { ok: false; error: 'other-year'; year: number };

export async function pickRetroGameAction(igdbId: unknown): Promise<PickGameResult> {
  const user = await requireUser();
  if (!Number.isSafeInteger(igdbId)) return { ok: false, error: 'not-found' };
  let game: IgdbGame | null;
  try {
    game = await getIgdbClient().getGame(igdbId as number);
  } catch (error) {
    console.error('IGDB:', error instanceof Error ? error.message : error);
    return { ok: false, error: error instanceof IgdbError && error.reason === 'not-configured' ? 'not-configured' : 'unavailable' };
  }
  if (!game) return { ok: false, error: 'not-found' };
  const result = await pickForRetro(await getDb(), user.id, game);
  refresh();
  return result;
}

export async function saveRetroDetailAction(entryId: string, input: DetailInput): Promise<{ ok: true; game: RetroGame } | { ok: false; error: DetailError }> {
  const user = await requireUser();
  const result = await saveRetroDetail(await getDb(), user.id, String(entryId), { month: input?.month, rating: input?.rating, hours: input?.hours });
  if (result.ok) refresh();
  return result;
}

export async function excludeFromRetroAction(entryId: string): Promise<boolean> {
  const user = await requireUser();
  const ok = await excludeFromRetro(await getDb(), user.id, String(entryId));
  if (ok) refresh();
  return ok;
}

export async function saveRankingAction(ids: unknown): Promise<boolean> {
  const user = await requireUser();
  const ok = await saveRanking(await getDb(), user.id, ids);
  if (ok) refresh();
  return ok;
}
