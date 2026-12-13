import { aliasedTable, and, desc, eq, gt, inArray, isNull, ne, or, sql } from 'drizzle-orm';
import type { Db } from '@/lib/db/connect';
import { comments, follows, postLikes, posts, users } from '@/lib/db/schema';

/**
 * Notificações (decisão de 30/11/2026), só dentro do app: curtiram meu post (agrupadas por post), comentaram meu post,
 * responderam meu comentário e novo seguidor. Elas são lidas das próprias curtidas, comentários e seguidores: descurtir,
 * apagar ou ocultar o comentário e deixar de seguir fazem a notificação sumir sozinha. O que aconteceu depois de
 * `users.notifications_seen_at` conta como não lido; abrir a página de notificações marca tudo como lido.
 */

/** Só os últimos 30 dias entram na lista (decisão de 03/12/2026; antes eram 90). */
export const NOTIFICATION_WINDOW_DAYS = 30;
/** Até quantas notificações a página mostra (as mais recentes). */
export const NOTIFICATIONS_LIMIT = 50;
/** Limite de linhas lidas por tipo antes de agrupar (proteção contra posts com milhares de curtidas). */
const ROWS_PER_KIND = 500;

export interface NotificationActor {
  id: string;
  name: string;
  username: string;
  avatarKey: string | null;
}

export type NotificationKind =
  'post-like' | 'post-comment' | 'comment-reply' | 'follow';

export interface Notification {
  /** Identificador estável (tipo + id do post, do comentário ou de quem seguiu). */
  key: string;
  kind: NotificationKind;
  /** Quem agiu por último (nas curtidas agrupadas, a curtida mais recente). */
  actor: NotificationActor;
  /** Nas curtidas agrupadas: quantas outras pessoas curtiram, além de `actor`. */
  others: number;
  at: Date;
  unread: boolean;
  postId: string | null;
  commentId: string | null;
  /** Começo do texto do post (curtida) ou do comentário (comentário e resposta). */
  excerpt: string;
}

const actorColumns = (table: typeof users) => ({
  id: table.id,
  name: table.name,
  username: table.username,
  avatarKey: table.avatarKey,
});

/** As notificações de uma pessoa, da mais recente para a mais antiga. */
export async function listNotifications(
  db: Db,
  userId: string,
  now = new Date(),
): Promise<Notification[]> {
  const since = new Date(
    now.getTime() - NOTIFICATION_WINDOW_DAYS * 24 * 60 * 60 * 1000,
  );
  const viewerQuery = db
    .select({ seenAt: users.notificationsSeenAt })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  const actor = aliasedTable(users, 'actor');

  const likeQuery = db
    .select({
      postId: posts.id,
      body: posts.body,
      at: postLikes.createdAt,
      actor: actorColumns(actor),
    })
    .from(postLikes)
    .innerJoin(posts, eq(posts.id, postLikes.postId))
    .innerJoin(actor, eq(actor.id, postLikes.userId))
    .where(
      and(
        eq(posts.userId, userId),
        ne(postLikes.userId, userId),
        gt(postLikes.createdAt, since),
      ),
    )
    .orderBy(desc(postLikes.createdAt))
    .limit(ROWS_PER_KIND);
  // Comentários visíveis de outras pessoas: no meu post, ou respondendo a um comentário meu (em qualquer post).
  const commentQuery = db
    .select({
      commentId: comments.id,
      postId: comments.postId,
      body: comments.body,
      at: comments.createdAt,
      parentId: comments.parentId,
      actor: actorColumns(actor),
    })
    .from(comments)
    .innerJoin(posts, eq(posts.id, comments.postId))
    .innerJoin(actor, eq(actor.id, comments.userId))
    .where(
      and(
        ne(comments.userId, userId),
        isNull(comments.deletedAt),
        isNull(comments.hiddenAt),
        gt(comments.createdAt, since),
        or(eq(posts.userId, userId), inArray(comments.parentId, db.select({ id: comments.id }).from(comments).where(eq(comments.userId, userId)))),
      ),
    )
    .orderBy(desc(comments.createdAt))
    .limit(ROWS_PER_KIND);
  const followQuery = db
    .select({ at: follows.createdAt, actor: actorColumns(actor) })
    .from(follows)
    .innerJoin(actor, eq(actor.id, follows.followerId))
    .where(and(eq(follows.followeeId, userId), gt(follows.createdAt, since)))
    .orderBy(desc(follows.createdAt))
    .limit(ROWS_PER_KIND);
  // As 4 consultas saem juntas (C6, 30/11/2026).
  const [[viewer], likeRows, commentRows, followRows] = await Promise.all([viewerQuery, likeQuery, commentQuery, followQuery]);
  if (!viewer) return [];
  const seenAt = viewer.seenAt;
  const unread = (at: Date) => !seenAt || at.getTime() > seenAt.getTime();
  // Quais desses comentários respondem a um comentário meu.
  const parentIds = [...new Set(commentRows.flatMap((row) => (row.parentId ? [row.parentId] : [])))];
  const myParents = new Set(
    parentIds.length > 0
      ? (await db.select({ id: comments.id }).from(comments).where(and(inArray(comments.id, parentIds), eq(comments.userId, userId)))).map((row) => row.id)
      : [],
  );

  const list: Notification[] = [];

  // Curtidas: uma notificação por post, com quem curtiu por último e quantas outras pessoas.
  const byPost = new Map<string, Notification>();
  for (const row of likeRows) {
    const current = byPost.get(row.postId);
    if (current) {
      current.others += 1;
      continue;
    }
    const item: Notification = {
      key: `post-like:${row.postId}`,
      kind: 'post-like',
      actor: row.actor,
      others: 0,
      at: row.at,
      unread: unread(row.at),
      postId: row.postId,
      commentId: null,
      excerpt: excerpt(row.body),
    };
    byPost.set(row.postId, item);
    list.push(item);
  }

  // Resposta a um comentário meu vira 'respondeu'; o resto no meu post vira 'comentou' (uma notificação só por comentário).
  for (const row of commentRows) {
    const kind: NotificationKind =
      row.parentId !== null && myParents.has(row.parentId) ? 'comment-reply' : 'post-comment';
    list.push({
      key: `${kind}:${row.commentId}`,
      kind,
      actor: row.actor,
      others: 0,
      at: row.at,
      unread: unread(row.at),
      postId: row.postId,
      commentId: row.commentId,
      excerpt: excerpt(row.body),
    });
  }

  for (const row of followRows) {
    list.push({
      key: `follow:${row.actor.id}`,
      kind: 'follow',
      actor: row.actor,
      others: 0,
      at: row.at,
      unread: unread(row.at),
      postId: null,
      commentId: null,
      excerpt: '',
    });
  }

  return list
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .slice(0, NOTIFICATIONS_LIMIT);
}

/** Quantas notificações não lidas (o número do sino). */
export async function unreadNotificationCount(
  db: Db,
  userId: string,
  now = new Date(),
): Promise<number> {
  // Uma ida ao banco só (C6, 30/11/2026), contando lá mesmo: curtidas contam uma vez por post (como na lista), e cada
  // comentário ou resposta e cada seguidor contam um. Vale o que veio depois da última visita às notificações e dentro
  // da janela de 90 dias. As regras são as mesmas de `listNotifications` (o teste confere as duas juntas).
  const since = new Date(now.getTime() - NOTIFICATION_WINDOW_DAYS * 24 * 60 * 60 * 1000).toISOString();
  const after = sql`greatest(coalesce(${users.notificationsSeenAt}, ${since}::timestamptz), ${since}::timestamptz)`;
  const [row] = await db
    .select({
      total: sql<number>`(
        (select count(distinct pl.post_id) from post_likes pl join posts p on p.id = pl.post_id
          where p.user_id = ${userId} and pl.user_id <> ${userId} and pl.created_at > ${after})
        + (select count(*) from comments c join posts p on p.id = c.post_id left join comments parent on parent.id = c.parent_id
          where c.user_id <> ${userId} and c.deleted_at is null and c.hidden_at is null and c.created_at > ${after}
            and (p.user_id = ${userId} or parent.user_id = ${userId}))
        + (select count(*) from follows f where f.followee_id = ${userId} and f.created_at > ${after})
      )::int`.mapWith(Number),
    })
    .from(users)
    .where(eq(users.id, userId));
  return Math.min(row?.total ?? 0, NOTIFICATIONS_LIMIT);
}

/** Abrir a página de notificações marca tudo como lido. */
export async function markNotificationsSeen(
  db: Db,
  userId: string,
  now = new Date(),
): Promise<void> {
  await db
    .update(users)
    .set({ notificationsSeenAt: now })
    .where(eq(users.id, userId));
}

/** Começo do texto, numa linha, até 80 caracteres. */
function excerpt(body: string): string {
  const line = body.replace(/\s+/g, ' ').trim();
  return line.length > 80 ? `${line.slice(0, 79).trimEnd()}…` : line;
}
