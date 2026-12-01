import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { AppFooter } from '@/app/_components/AppFooter';
import { AppTopBars } from '@/app/_components/AppTopBars';
import { requireViewer } from '@/lib/auth/current-user';
import { getDb } from '@/lib/db';
import { gamePath } from '@/lib/game/path';
import { coverUrl } from '@/lib/igdb/igdb';
import { getPublicProfile } from '@/lib/profile/profile';
import { defaultGallerySort } from '@/lib/shelf/gallery';
import { getShelfColumn } from '@/lib/shelf/shelf';
import { isShelfStatus } from '@/lib/shelf/status';
import { listTags } from '@/lib/shelf/tags';
import styles from '../../../profile.module.css';
import { ShelfGallery, type GalleryCard } from '../../../_components/ShelfGallery';
import { galleryTitle } from '@/lib/page-titles';
import { PageSkeleton } from '@/app/_components/PageSkeleton';

export async function generateMetadata({ params }: PageProps<'/perfil/[username]/jogos/[coluna]'>): Promise<Metadata> {
  const { username, coluna } = await params;
  return { title: await galleryTitle(username, coluna, 'Jogos') };
}

/** Galeria "Ver todos os jogos" de uma coluna da Game Shelf (decisão de 30/11/2026). */
async function Gallery({ params, searchParams }: { params: Promise<{ username: string; coluna: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const viewer = await requireViewer();
  const { username, coluna } = await params;
  if (!isShelfStatus(coluna)) notFound();
  const db = await getDb();
  const profile = await getPublicProfile(db, decodeURIComponent(username).toLowerCase());
  if (!profile) notFound();
  const [items, tags] = await Promise.all([getShelfColumn(db, profile.id, coluna), listTags(db, profile.id)]);
  const { colecao } = await searchParams;
  const cards: GalleryCard[] = items.map((item) => ({
    entryId: item.entryId,
    name: item.game.name,
    href: gamePath(item.game),
    coverUrl: coverUrl(item.game.coverImageId, 'cover_big'),
    thumbUrl: coverUrl(item.game.coverImageId, 'cover_small'),
    platform: item.platform,
    rating: item.rating,
    position: item.position,
    addedAt: item.addedAt.getTime(),
    endedYear: item.endedYear,
    endedMonth: item.endedMonth,
    tagIds: item.tags.map((tag) => tag.id),
  }));
  return (
    <div className={styles.page}>
      <AppTopBars viewer={viewer} />
      <main className={styles.content}>
        <ShelfGallery
          status={coluna}
          cards={cards}
          tags={tags.map((tag) => ({ id: tag.id, name: tag.name, color: tag.color }))}
          initialSort={defaultGallerySort(coluna)}
          initialTagId={typeof colecao === 'string' && tags.some((tag) => tag.id === colecao) ? colecao : ''}
          profileName={profile.name}
          profileHref={`/perfil/${profile.username}`}
        />
      </main>
      <AppFooter />
    </div>
  );
}

export default function GalleryPage({ params, searchParams }: PageProps<'/perfil/[username]/jogos/[coluna]'>) {
  return (
    <Suspense fallback={<PageSkeleton layout="list" />}>
      <Gallery params={params} searchParams={searchParams} />
    </Suspense>
  );
}

