import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageSkeleton } from '@/app/_components/PageSkeleton';
import { requireViewer } from '@/lib/auth/current-user';
import { getDb } from '@/lib/db';
import { retroMessages as t } from '@/lib/retro/messages';
import { getRetro, lastAllowedMonth } from '@/lib/retro/retro';
import { AppTopBars } from '@/app/_components/AppTopBars';
import { AppFooter } from '@/app/_components/AppFooter';
import { RetroJourney } from './_components/RetroJourney';
import styles from './retro.module.css';

export const metadata: Metadata = { title: t.title };

async function Retrospective() {
  const viewer = await requireViewer();
  const retro = await getRetro(await getDb(), viewer.id);
  return (
    <div className={styles.page}>
      <AppTopBars viewer={viewer} />
      <main className={styles.content}>
        <h1 className={styles.title}>{t.title}</h1>
        <RetroJourney initialGames={retro.games} initialRanked={retro.ranked} lastMonth={lastAllowedMonth(new Date())} username={viewer.username} />
      </main>
      <AppFooter />
    </div>
  );
}

export default function RetrospectivePage() {
  return (
    <Suspense fallback={<PageSkeleton layout="profile" />}>
      <Retrospective />
    </Suspense>
  );
}
