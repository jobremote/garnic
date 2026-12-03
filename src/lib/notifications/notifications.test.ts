import { and, eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';
import { registerUser } from '@/lib/auth/users';
import type { Db } from '@/lib/db/connect';
import { postLikes, users } from '@/lib/db/schema';
import { addComment, deleteComment, setCommentHidden, setPostLike } from '@/lib/feed/comments';
import { followUser, unfollowUser } from '@/lib/feed/follows';
import { createPost } from '@/lib/feed/posts';
import { createTestDb, validSignup } from '@/test/db';
import { listNotifications, markNotificationsSeen, unreadNotificationCount } from './notifications';

const T0 = new Date('2026-11-30T12:00:00.000Z');
const at = (minutes: number) => new Date(T0.getTime() + minutes * 60_000);
const NOW = at(600);

let db: Db;
beforeAll(async () => {
  db = await createTestDb();
});

let counter = 0;
async function account(name = 'Pessoa') {
  counter += 1;
  const result = await registerUser(db, { ...validSignup, name: `${name} Silva`, username: `notif${counter}`, email: `notif${counter}@email.com` }, T0);
  if (!result.ok) throw new Error(JSON.stringify(result));
  await db.update(users).set({ emailVerifiedAt: T0 }).where(eq(users.id, result.user.id));
  return result.user.id;
}
async function postBy(userId: string, body = 'Finalmente zerei Elden Ring') {
  const result = await createPost(db, userId, { body }, T0);
  if (!result.ok) throw new Error('post');
  return result.postId;
}
async function like(userId: string, postId: string, minutes: number) {
  await setPostLike(db, userId, postId, true);
  await db.update(postLikes).set({ createdAt: at(minutes) }).where(and(eq(postLikes.postId, postId), eq(postLikes.userId, userId)));
}
async function comment(userId: string, postId: string, body: string, minutes: number, parentId?: string) {
  const result = await addComment(db, userId, postId, { body, parentId }, at(minutes));
  if (!result.ok) throw new Error('comentário');
  return result.commentId;
}

describe('notificações', () => {
  it('curtidas no mesmo post viram uma só, com quem curtiu por último e quantas outras pessoas', async () => {
    const owner = await account('Dona');
    const [ana, bia, caio] = [await account('Ana'), await account('Bia'), await account('Caio')];
    const post = await postBy(owner);
    await like(ana, post, 1);
    await like(bia, post, 2);
    await like(caio, post, 3);
    await like(owner, post, 4); // a própria curtida não notifica
    const list = await listNotifications(db, owner, NOW);
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ kind: 'post-like', others: 2, postId: post, unread: true, excerpt: 'Finalmente zerei Elden Ring' });
    expect(list[0].actor.name).toBe('Caio Silva');
    // Descurtir tira da contagem.
    await setPostLike(db, caio, post, false);
    expect((await listNotifications(db, owner, NOW))[0]).toMatchObject({ others: 1, actor: { name: 'Bia Silva' } });
  });

  it('comentário no meu post e resposta ao meu comentário em post de outra pessoa', async () => {
    const me = await account('Eu');
    const ana = await account('Ana');
    const myPost = await postBy(me);
    const anaPost = await postBy(ana);
    await comment(ana, myPost, 'Que jogo!', 5);
    const mine = await comment(me, anaPost, 'Também zerei', 6);
    await comment(ana, anaPost, 'Boa!', 7, mine);
    await comment(ana, anaPost, 'Outro comentário no post dela', 8); // não é comigo
    const list = await listNotifications(db, me, NOW);
    expect(list.map((item) => item.kind)).toEqual(['comment-reply', 'post-comment']);
    expect(list[0]).toMatchObject({ postId: anaPost, excerpt: 'Boa!' });
  });

  it('resposta a um comentário meu no meu próprio post conta como resposta, não duas vezes', async () => {
    const me = await account('Eu');
    const ana = await account('Ana');
    const post = await postBy(me);
    const mine = await comment(me, post, 'Alguém já zerou?', 1);
    await comment(ana, post, 'Eu!', 2, mine);
    expect((await listNotifications(db, me, NOW)).map((item) => item.kind)).toEqual(['comment-reply']);
  });

  it('comentário excluído ou ocultado some das notificações', async () => {
    const me = await account('Eu');
    const ana = await account('Ana');
    const post = await postBy(me);
    const first = await comment(ana, post, 'Vai sumir', 1);
    const second = await comment(ana, post, 'Vai ser ocultado', 2);
    expect(await listNotifications(db, me, NOW)).toHaveLength(2);
    await deleteComment(db, ana, first, at(3));
    await setCommentHidden(db, me, second, true, at(4));
    expect(await listNotifications(db, me, NOW)).toHaveLength(0);
  });

  it('novo seguidor; deixar de seguir tira a notificação', async () => {
    const me = await account('Eu');
    const ana = await account('Ana');
    await followUser(db, ana, me);
    const list = await listNotifications(db, me, new Date(Date.now() + 60_000));
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ kind: 'follow', actor: { name: 'Ana Silva' } });
    await unfollowUser(db, ana, me);
    expect(await listNotifications(db, me, new Date(Date.now() + 60_000))).toHaveLength(0);
  });

  it('abrir as notificações marca como lido; o que vem depois é não lido', async () => {
    const me = await account('Eu');
    const ana = await account('Ana');
    const post = await postBy(me);
    await comment(ana, post, 'Primeiro', 1);
    await comment(ana, post, 'Segundo', 2);
    expect(await unreadNotificationCount(db, me, NOW)).toBe(2);
    await markNotificationsSeen(db, me, at(3));
    expect(await unreadNotificationCount(db, me, NOW)).toBe(0);
    await comment(ana, post, 'Terceiro', 4);
    const list = await listNotifications(db, me, NOW);
    expect(list.map((item) => item.unread)).toEqual([true, false, false]);
  });

  it('só os últimos 30 dias', async () => {
    const me = await account('Eu');
    const ana = await account('Ana');
    const post = await postBy(me);
    await comment(ana, post, 'Antigo', 1);
    expect(await listNotifications(db, me, new Date(T0.getTime() + 31 * 24 * 60 * 60_000))).toHaveLength(0);
  });
});

describe('contador do sino (uma consulta só)', () => {
  it('bate com as não lidas da lista: curtidas por post, comentários, respostas e seguidores', async () => {
    const me = await account('Eu');
    const [ana, bia] = [await account('Ana'), await account('Bia')];
    const post = await postBy(me);
    const other = await postBy(ana);
    await like(ana, post, 1);
    await like(bia, post, 2);
    await comment(ana, post, 'Comentário', 3);
    const mine = await comment(me, other, 'Meu comentário', 4);
    await comment(bia, other, 'Resposta', 5, mine);
    await comment(me, post, 'Eu mesmo', 6);
    await followUser(db, bia, me);
    const now = new Date(Date.now() + 60_000);
    const list = await listNotifications(db, me, now);
    expect(await unreadNotificationCount(db, me, now)).toBe(list.filter((item) => item.unread).length);
    expect(list.filter((item) => item.unread)).toHaveLength(4);
    await markNotificationsSeen(db, me, now);
    expect(await unreadNotificationCount(db, me, new Date(now.getTime() + 1000))).toBe(0);
  });
});
