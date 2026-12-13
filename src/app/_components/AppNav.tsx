'use client';

import Link from 'next/link';
import { Suspense, use } from 'react';
import { IconLink, TabBar } from 'nogasds';
import { navMessages as t } from '@/lib/notifications/messages';
import { AccountMenu } from './AccountMenu';
import styles from './app-top-bars.module.css';

export type NavSection = 'inicio' | 'buscar' | 'notificacoes' | 'perfil';

interface NavProps {
  current?: NavSection;
  unread: number;
}

/**
 * O número do sino chega depois do resto da página (C6, 30/11/2026): a barra aparece na hora, sem número, e o número
 * entra quando a consulta termina, sem segurar a página.
 */
interface StreamedProps {
  current?: NavSection;
  unread: Promise<number>;
}
function Count({ unread, children }: { unread: Promise<number>; children: (count: number) => React.ReactNode }) {
  return <>{children(use(unread))}</>;
}
function WithUnread({ unread, children }: { unread: Promise<number>; children: (count: number) => React.ReactNode }) {
  return (
    <Suspense fallback={children(0)}>
      <Count unread={unread}>{children}</Count>
    </Suspense>
  );
}

export function DesktopNav(props: StreamedProps & { name: string; username: string; avatarUrl?: string }) {
  return <WithUnread unread={props.unread}>{(count) => <DesktopNavActions {...props} unread={count} />}</WithUnread>;
}

export function MobileNav(props: StreamedProps & { username: string }) {
  return <WithUnread unread={props.unread}>{(count) => <MobileTabBar {...props} unread={count} />}</WithUnread>;
}

/** Ações da barra superior no desktop: Início, Notificações (com o número de não lidas) e o menu do avatar. */
export function DesktopNavActions({ current, unread, name, username, avatarUrl }: NavProps & { name: string; username: string; avatarUrl?: string }) {
  return (
    <nav className={styles.actions} aria-label={t.navLabel}>
      <IconLink icon="home" label={t.home} href="/" linkComponent={Link} current={current === 'inicio'} />
      <IconLink icon="notifications" label={t.notificationsWithCount(unread)} href="/notificacoes" badge={unread} linkComponent={Link} current={current === 'notificacoes'} />
      <AccountMenu name={name} username={username} avatarUrl={avatarUrl} />
    </nav>
  );
}

/** Barra de abas fixa embaixo, só no celular: Início, Buscar, Notificações e Perfil. */
export function MobileTabBar({ current, unread, username }: NavProps & { username: string }) {
  return (
    <TabBar
      className={styles.tabBar}
      label={t.navLabel}
      linkComponent={Link}
      items={[
        { label: t.home, icon: 'home', href: '/', active: current === 'inicio' },
        { label: t.search, icon: 'search', href: '/buscar', active: current === 'buscar' },
        { label: t.notifications, icon: 'notifications', href: '/notificacoes', active: current === 'notificacoes', badge: unread, badgeLabel: t.unreadCount(unread) },
        { label: t.profile, icon: 'person', href: `/perfil/${username}`, active: current === 'perfil' },
      ]}
    />
  );
}
