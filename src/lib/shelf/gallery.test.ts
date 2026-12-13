import { describe, expect, it } from 'vitest';
import { arrangeGallery, defaultGallerySort, type GallerySortable } from './gallery';

const item = (name: string, position: number, extra: Partial<GallerySortable> = {}): GallerySortable => ({
  name,
  position,
  addedAt: position * 1000,
  endedYear: null,
  endedMonth: null,
  tagIds: [],
  ...extra,
});

const games = [
  item('Hades', 0, { endedYear: 2024, endedMonth: 5, addedAt: 3000, tagIds: ['t1'] }),
  item('Élden Ring', 1, { endedYear: 2026, endedMonth: 3, addedAt: 1000 }),
  item('Celeste', 2, { addedAt: 2000, tagIds: ['t1'] }),
  item('Bloodborne', 3, { endedYear: 2026, endedMonth: null, addedAt: 4000 }),
];
const names = (list: GallerySortable[]) => list.map((game) => game.name);

describe('galeria "Ver todos"', () => {
  it('Zerado abre pela data de zeramento; as outras colunas pela ordem da Game Shelf', () => {
    expect(defaultGallerySort('zerado')).toBe('ended-desc');
    expect(defaultGallerySort('jogando')).toBe('board-asc');
  });

  it('data de zeramento nos dois sentidos, sem data sempre no fim', () => {
    expect(names(arrangeGallery(games, { sort: 'ended-desc' }))).toEqual(['Élden Ring', 'Bloodborne', 'Hades', 'Celeste']);
    expect(names(arrangeGallery(games, { sort: 'ended-asc' }))).toEqual(['Hades', 'Bloodborne', 'Élden Ring', 'Celeste']);
  });

  it('data em que adicionou, nome e ordem da Game Shelf', () => {
    expect(names(arrangeGallery(games, { sort: 'added-desc' }))).toEqual(['Bloodborne', 'Hades', 'Celeste', 'Élden Ring']);
    expect(names(arrangeGallery(games, { sort: 'name-asc' }))).toEqual(['Bloodborne', 'Celeste', 'Élden Ring', 'Hades']);
    expect(names(arrangeGallery(games, { sort: 'board-desc' }))).toEqual(['Bloodborne', 'Celeste', 'Élden Ring', 'Hades']);
  });

  it('busca sem acento e filtro por coleção', () => {
    expect(names(arrangeGallery(games, { sort: 'board-asc', query: 'elden' }))).toEqual(['Élden Ring']);
    expect(names(arrangeGallery(games, { sort: 'board-asc', tagId: 't1' }))).toEqual(['Hades', 'Celeste']);
    expect(arrangeGallery(games, { sort: 'board-asc', tagId: 't1', query: 'zelda' })).toEqual([]);
  });
});
