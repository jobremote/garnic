'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { CoverCard, ItemCard, SearchField, SegmentedControl, Select, type TagColor } from 'nogasds';
import { arrangeGallery, GALLERY_SORTS, isGallerySort, type GallerySort } from '@/lib/shelf/gallery';
import { galleryMessages as t, tagMessages as tm } from '@/lib/shelf/messages';
import type { ShelfStatus } from '@/lib/shelf/status';
import { EntryViewModal } from './EntryViewModal';
import styles from './shelf-gallery.module.css';

/** Um jogo da galeria, só com o que a tela precisa. */
export interface GalleryCard {
  entryId: string;
  name: string;
  coverUrl?: string;
  thumbUrl?: string;
  platform: string | null;
  rating: number | null;
  position: number;
  addedAt: number;
  endedYear: number | null;
  endedMonth: number | null;
  tagIds: string[];
}

type View = 'grid' | 'list';

/** Galeria "Ver todos os jogos" de uma coluna: busca, ordenação, filtro por coleção e grade ou lista (decisão de 30/11/2026). */
export function ShelfGallery({
  status,
  cards,
  tags,
  initialSort,
  initialTagId,
  profileName,
  profileHref,
}: {
  status: ShelfStatus;
  cards: GalleryCard[];
  tags: { id: string; name: string; color: TagColor }[];
  initialSort: GallerySort;
  initialTagId: string;
  profileName: string;
  profileHref: string;
}) {
  const [sort, setSort] = useState<GallerySort>(initialSort);
  const [query, setQuery] = useState('');
  const [tagId, setTagId] = useState(initialTagId);
  const [view, setView] = useState<View>('grid');
  /** Entrada aberta (a mesma janela do kanban; decisão de 03/12/2026). */
  const [opened, setOpened] = useState<string | null>(null);
  const router = useRouter();
  const shown = useMemo(() => arrangeGallery(cards, { sort, query, tagId }), [cards, sort, query, tagId]);
  const tagById = new Map(tags.map((tag) => [tag.id, tag]));
  const detail = (card: GalleryCard) =>
    card.endedYear ? t.ended(card.endedMonth, card.endedYear) : (card.platform ?? undefined);

  return (
    <section className={styles.gallery} aria-labelledby="gallery-title">
      <div className={styles.head}>
        <Link className={styles.back} href={profileHref}>
          {t.back(profileName)}
        </Link>
        <h1 id="gallery-title" className={styles.title}>
          {t.title(status)}{' '}
          <span className={styles.count}>{t.count(cards.length)}</span>
        </h1>
      </div>

      <div className={styles.toolbar}>
        <SearchField
          containerClassName={styles.search}
          label={t.searchLabel}
          placeholder={t.searchLabel}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onClear={() => setQuery('')}
        />
        <Select containerClassName={styles.select} label={t.sortLabel} placeholder={null} value={sort} onChange={(event) => isGallerySort(event.target.value) && setSort(event.target.value)}>
          {GALLERY_SORTS.map((value) => (
            <option key={value} value={value}>
              {t.sort[value]}
            </option>
          ))}
        </Select>
        {tags.length > 0 ? (
          <Select containerClassName={styles.select} label={tm.filterLabel} placeholder={null} value={tagId} onChange={(event) => setTagId(event.target.value)}>
            <option value="">{tm.filterAll}</option>
            {tags.map((tag) => (
              <option key={tag.id} value={tag.id}>
                {tag.name}
              </option>
            ))}
          </Select>
        ) : null}
        <SegmentedControl
          className={styles.view}
          label={t.viewLabel}
          value={view}
          onChange={setView}
          options={[
            { value: 'grid', label: t.grid, icon: 'apps' },
            { value: 'list', label: t.list, icon: 'menu' },
          ]}
        />
      </div>

      {shown.length === 0 ? (
        <p className={styles.empty}>{cards.length === 0 ? t.emptyColumn : t.empty}</p>
      ) : (
        <ul className={view === 'grid' ? styles.grid : styles.list} aria-label={t.title(status)}>
          {shown.map((card) => (
            <li key={card.entryId}>
              <button type="button" className={styles.item} onClick={() => setOpened(card.entryId)}>
                {view === 'grid' ? (
                  <CoverCard title={card.name} detail={detail(card)} rating={card.rating ?? undefined} src={card.coverUrl} />
                ) : (
                  <ItemCard
                    title={card.name}
                    detail={detail(card)}
                    rating={card.rating ?? undefined}
                    thumbnail={card.thumbUrl}
                    tagsLabel={tm.tagsLabel}
                    tags={card.tagIds.flatMap((id) => {
                      const tag = tagById.get(id);
                      return tag ? [{ label: tag.name, color: tag.color }] : [];
                    })}
                  />
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
      {opened ? (
        <EntryViewModal
          key={opened}
          entryId={opened}
          onClose={() => setOpened(null)}
          onEdit={(entryId) => router.push(`${profileHref}?editar=${entryId}`)}
          onReported={() => setOpened(null)}
        />
      ) : null}
    </section>
  );
}
