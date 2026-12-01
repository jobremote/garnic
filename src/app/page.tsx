import type { Metadata } from 'next';
import { Suspense } from 'react';
import { requireViewer } from '@/lib/auth/current-user';
import { FeedView } from './feed/_components/FeedView';
import type { FeedTab } from './feed/_components/FeedTabs';
import { PageSkeleton } from '@/app/_components/PageSkeleton';

export const metadata: Metadata = { title: { absolute: 'Início · Garnic' } };

/** Início: o feed (abas Seguindo e Meus jogos). Só para quem está logado. */
async function Feed({ searchParams }: { searchParams: Promise<{ aba?: string | string[] }> }) {
  const viewer = await requireViewer();
  const { aba } = await searchParams;
  const tab: FeedTab = aba === 'meus-jogos' ? 'meus-jogos' : 'seguindo';
  return <FeedView viewer={viewer} tab={tab} />;
}

export default function HomePage({ searchParams }: PageProps<'/'>) {
  return (
    <Suspense fallback={<PageSkeleton layout="feed" />}>
      <Feed searchParams={searchParams} />
    </Suspense>
  );
}
