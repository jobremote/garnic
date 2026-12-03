import type { IgdbGame } from '@/lib/igdb/igdb';

/** Linha de apoio de um resultado de busca: ano e até três plataformas. */
export const resultDetail = (game: Pick<IgdbGame, 'releasedAt' | 'platforms'>) => {
  const year = game.releasedAt ? String(game.releasedAt.getUTCFullYear()) : null;
  const platforms = game.platforms.slice(0, 3).join(', ');
  const extra = game.platforms.length > 3 ? ` +${game.platforms.length - 3}` : '';
  return [year, platforms ? `${platforms}${extra}` : null].filter(Boolean).join(' · ');
};
