'use client';

import Link from 'next/link';
import { Avatar, NotificationItem } from 'nogasds';
import { notificationMessages as t } from '@/lib/notifications/messages';
import styles from './notificacoes.module.css';

/** Uma notificação já pronta para a tela (texto montado no servidor). */
export interface NotificationRow {
  key: string;
  href: string;
  unread: boolean;
  actorName: string;
  avatarUrl?: string;
  phrase: string;
  excerpt?: string;
  at: string;
  time: string;
}

/** Lista de notificações: cada linha leva ao post (curtida, comentário, resposta) ou ao perfil de quem seguiu. */
export function NotificationList({ rows }: { rows: NotificationRow[] }) {
  return (
    <ul className={styles.list} aria-label={t.title}>
      {rows.map((row) => (
        <li key={row.key}>
          <NotificationItem
            linkComponent={Link}
            href={row.href}
            unread={row.unread}
            unreadLabel={t.unread}
            avatar={<Avatar name={row.actorName} src={row.avatarUrl} size="md" />}
            message={
              <>
                <strong>{row.actorName}</strong>
                {row.phrase}
              </>
            }
            excerpt={row.excerpt}
            time={<time dateTime={row.at}>{row.time}</time>}
          />
        </li>
      ))}
    </ul>
  );
}
