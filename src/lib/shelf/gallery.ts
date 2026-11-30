import type { ShelfStatus } from './status';

/** Galeria "Ver todos os jogos" de uma coluna (decisão de 30/11/2026): ordenações, busca e filtro por coleção. */

export const GALLERY_SORTS = ['ended-desc', 'ended-asc', 'added-desc', 'added-asc', 'name-asc', 'name-desc', 'board-asc', 'board-desc'] as const;
export type GallerySort = (typeof GALLERY_SORTS)[number];
export const isGallerySort = (value: unknown): value is GallerySort => typeof value === 'string' && (GALLERY_SORTS as readonly string[]).includes(value);

/** Zerado abre pela data de zeramento; as outras colunas, pela ordem da Game Shelf. */
export const defaultGallerySort = (status: ShelfStatus): GallerySort => (status === 'zerado' ? 'ended-desc' : 'board-asc');

/** O mínimo que a galeria precisa de cada jogo para ordenar e filtrar. */
export interface GallerySortable {
  name: string;
  /** Posição na ordem manual da coluna. */
  position: number;
  /** Quando entrou na Game Shelf (ms). */
  addedAt: number;
  endedYear: number | null;
  endedMonth: number | null;
  tagIds: string[];
}

const collator = new Intl.Collator('pt-BR', { sensitivity: 'base', numeric: true });

/** Data de zeramento comparável (ano e mês; sem mês conta como o começo do ano). Sem data: null. */
const endedKey = (item: GallerySortable) => (item.endedYear ? item.endedYear * 100 + (item.endedMonth ?? 0) : null);

/** Tira acentos e caixa para a busca pelo nome. */
const fold = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/**
 * Aplica busca, filtro por coleção e ordenação. Na data de zeramento, jogos sem data vão sempre para o fim; empates
 * caem na ordem da Game Shelf.
 */
export function arrangeGallery<T extends GallerySortable>(items: T[], options: { sort: GallerySort; query?: string; tagId?: string }): T[] {
  const query = fold(options.query?.trim() ?? '');
  const filtered = items.filter((item) => (!options.tagId || item.tagIds.includes(options.tagId)) && (!query || fold(item.name).includes(query)));
  const [field, direction] = options.sort.split('-') as ['ended' | 'added' | 'name' | 'board', 'asc' | 'desc'];
  const sign = direction === 'asc' ? 1 : -1;
  return [...filtered].sort((a, b) => {
    let diff = 0;
    if (field === 'ended') {
      const ka = endedKey(a);
      const kb = endedKey(b);
      if (ka === null || kb === null) diff = ka === kb ? 0 : ka === null ? 1 : -1; // sem data no fim, nos dois sentidos
      else diff = (ka - kb) * sign;
    } else if (field === 'added') diff = (a.addedAt - b.addedAt) * sign;
    else if (field === 'name') diff = collator.compare(a.name, b.name) * sign;
    else diff = (a.position - b.position) * sign;
    return diff || a.position - b.position;
  });
}
