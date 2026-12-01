'use client';

import { useState } from 'react';
import { gameMessages as t } from '@/lib/game/messages';
import styles from '../game.module.css';

/** Quantas plataformas aparecem antes do "+N" (C10, 30/11/2026), como na busca de jogos. */
export const PLATFORMS_SHOWN = 4;

/** Ano e plataformas do cabeçalho do jogo. Com muitas plataformas, mostra 4 e um botão "+N" que revela o resto. */
export function GameMeta({ year, platforms }: { year?: string; platforms: string[] }) {
  const [all, setAll] = useState(false);
  const hidden = platforms.length - PLATFORMS_SHOWN;
  const shown = all || hidden <= 0 ? platforms : platforms.slice(0, PLATFORMS_SHOWN);
  const text = [year, shown.join(', ') || null].filter(Boolean).join(' · ');
  return (
    <>
      {text}
      {!all && hidden > 0 ? (
        <>
          {' '}
          <button type="button" className={styles.morePlatforms} onClick={() => setAll(true)} aria-label={t.morePlatformsLabel(hidden)}>
            +{hidden}
          </button>
        </>
      ) : null}
    </>
  );
}
