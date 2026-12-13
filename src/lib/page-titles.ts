import 'server-only';
import { eq } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth/current-user';
import { getDb } from '@/lib/db';
import { posts, users } from '@/lib/db/schema';
import { findGame } from '@/lib/game/page';
import { getPublicProfile } from '@/lib/profile/profile';
import { isShelfStatus, STATUS_LABEL } from '@/lib/shelf/status';

/**
 * Títulos da aba do navegador com o nome do que está na tela (C8, 30/11/2026): "Hollow Knight", "Ana Souza
 * (@ana.souza)", "Zerado · Ana Souza". Só para quem está logado (as páginas são fechadas): sem sessão, fica o título
 * genérico, para não mostrar nomes a quem não entrou. O " · Garnic" vem do modelo do layout.
 */
/** Título quando o jogo, a pessoa ou o post não existe (a página mostra o "não encontrado"). */
const NOT_FOUND = 'Página não encontrada';

async function signedIn() {
  return (await getCurrentUser()) !== null;
}

export async function gameTitle(slug: string, fallback: string): Promise<string> {
  if (!(await signedIn())) return fallback;
  const game = await findGame(await getDb(), decodeURIComponent(slug));
  return game?.name ?? NOT_FOUND;
}

export async function profileTitle(username: string, fallback: string): Promise<string> {
  if (!(await signedIn())) return fallback;
  const profile = await getPublicProfile(await getDb(), decodeURIComponent(username).toLowerCase());
  return profile ? `${profile.name} (@${profile.username})` : NOT_FOUND;
}

export async function galleryTitle(username: string, column: string, fallback: string): Promise<string> {
  if (!(await signedIn()) || !isShelfStatus(column)) return fallback;
  const profile = await getPublicProfile(await getDb(), decodeURIComponent(username).toLowerCase());
  return profile ? `${STATUS_LABEL[column]} · ${profile.name}` : NOT_FOUND;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function postTitle(id: string, fallback: string): Promise<string> {
  if (!(await signedIn()) || !UUID.test(id)) return fallback;
  const [row] = await (await getDb())
    .select({ name: users.name })
    .from(posts)
    .innerJoin(users, eq(users.id, posts.userId))
    .where(eq(posts.id, id))
    .limit(1);
  return row ? `Post de ${row.name}` : NOT_FOUND;
}
