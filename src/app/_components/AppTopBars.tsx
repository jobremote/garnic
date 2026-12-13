import Image from 'next/image';
import Link from 'next/link';
import { MobileTopBar, TopBar } from 'nogasds';
import { SearchBox } from '@/app/buscar/_components/SearchBox';
import type { CurrentUser } from '@/lib/auth/current-user';
import { getDb } from '@/lib/db';
import { navMessages as t } from '@/lib/notifications/messages';
import { unreadNotificationCount } from '@/lib/notifications/notifications';
import { mediaUrl } from '@/lib/profile/images';
import { AccountMenu } from './AccountMenu';
import { DesktopNav, MobileNav, type NavSection } from './AppNav';
import styles from './app-top-bars.module.css';

export type { NavSection };

/**
 * Navegação de quem está logado (decisão de 30/11/2026). Desktop: barra superior com a marca (leva ao feed), a busca,
 * Início, Notificações com o número de não lidas e o menu do avatar. Celular: barra superior com a marca e o avatar, e a barra
 * de abas fixa embaixo (Início, Buscar, Notificações e Perfil).
 */
export function AppTopBars({ viewer, current, query }: { viewer: CurrentUser; current?: NavSection; /** Texto da busca, em `/buscar`. */ query?: string }) {
  // Não espera: o número do sino chega pela barra quando ficar pronto (C6).
  const unread = getDb()
    .then((db) => unreadNotificationCount(db, viewer.id))
    .catch(() => 0); // se a contagem falhar, a barra segue sem número
  const avatarUrl = mediaUrl(viewer.avatarKey);
  const brand = (
    <Link href="/" className={styles.brand} aria-label={t.brandLabel}>
      <Image src="/logo-garnic.png" alt="" width={186} height={96} className={styles.logo} priority />
    </Link>
  );
  return (
    <>
      <TopBar
        className={styles.desktopOnly}
        brand={brand}
        search={<SearchBox initialQuery={query} />}
        actions={<DesktopNav current={current} unread={unread} name={viewer.name} username={viewer.username} avatarUrl={avatarUrl} />}
      />
      <MobileTopBar className={styles.mobileOnly} brand={brand} actions={<AccountMenu name={viewer.name} username={viewer.username} avatarUrl={avatarUrl} />} />
      <div className={styles.tabBarSpace} aria-hidden="true" />
      <MobileNav current={current} unread={unread} username={viewer.username} />
    </>
  );
}
