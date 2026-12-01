import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Banner } from 'nogasds';
import { AppFooter } from '@/app/_components/AppFooter';
import { AppTopBars } from '@/app/_components/AppTopBars';
import { requireViewer } from '@/lib/auth/current-user';
import { getDb } from '@/lib/db';
import { timeAgo } from '@/lib/feed/time';
import { notificationMessages as t } from '@/lib/notifications/messages';
import { listNotifications, markNotificationsSeen, type Notification } from '@/lib/notifications/notifications';
import { mediaUrl } from '@/lib/profile/images';
import feed from '../feed/feed.module.css';
import { NotificationList } from './NotificationList';
import styles from './notificacoes.module.css';
import { PageSkeleton } from '@/app/_components/PageSkeleton';

export const metadata: Metadata = { title: 'Notificações' };

const phrase = (item: Notification) => {
  switch (item.kind) {
    case 'post-like':
      return t.postLike(item.others);
    case 'post-comment':
      return t.postComment;
    case 'comment-reply':
      return t.commentReply;
    case 'follow':
      return t.follow;
  }
};

const href = (item: Notification) => (item.kind === 'follow' || !item.postId ? `/perfil/${item.actor.username}` : `/post/${item.postId}`);

/** Notificações (decisão de 30/11/2026): abrir a página marca tudo como lido; as novas aparecem destacadas desta vez. */
async function Notifications() {
  const viewer = await requireViewer();
  const db = await getDb();
  const now = new Date();
  const list = await listNotifications(db, viewer.id, now);
  await markNotificationsSeen(db, viewer.id, now);
  return (
    <div className={feed.page}>
      <AppTopBars viewer={viewer} current="notificacoes" />
      <main className={feed.postLayout}>
        <h1 className={styles.title}>{t.title}</h1>
        {list.length === 0 ? (
          <Banner title={t.empty}>{t.emptyText}</Banner>
        ) : (
          <>
            <NotificationList
              rows={list.map((item) => ({
                key: item.key,
                href: href(item),
                unread: item.unread,
                actorName: item.actor.name,
                avatarUrl: mediaUrl(item.actor.avatarKey),
                phrase: phrase(item),
                excerpt: item.excerpt ? `“${item.excerpt}”` : undefined,
                at: item.at.toISOString(),
                time: timeAgo(item.at, now),
              }))}
            />
            <p className={styles.note}>{t.window}</p>
          </>
        )}
      </main>
      <AppFooter />
    </div>
  );
}

export default function NotificationsPage() {
  return (
    <Suspense fallback={<PageSkeleton layout="list" />}>
      <Notifications />
    </Suspense>
  );
}
