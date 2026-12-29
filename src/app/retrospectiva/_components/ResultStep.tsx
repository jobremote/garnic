'use client';

import { useEffect, useState } from 'react';
import { Banner, Button, ButtonLink } from 'nogasds';
import { retroMessages as t } from '@/lib/retro/messages';
import { topSize, type RetroGame } from '@/lib/retro/rules';
import styles from '../retro.module.css';
import { drawRetroImage } from './draw-image';

const FILE_NAME = 'garnic-retrospectiva-2026.png';

export function ResultStep({ games, username, onAdjust, onEditGames }: { games: RetroGame[]; username: string; onAdjust: () => void; onEditGames: () => void }) {
  const [image, setImage] = useState<{ url: string; file: File } | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // A imagem só é redesenhada quando algo que aparece nela muda.
  const content = JSON.stringify(games.map((game) => [game.entryId, game.name, game.coverUrl, game.rating, game.hours]));

  useEffect(() => {
    let url: string | undefined;
    let cancelled = false;
    drawRetroImage(games, username).then(
      (blob) => {
        if (cancelled) return;
        url = URL.createObjectURL(blob);
        setImage({ url, file: new File([blob], FILE_NAME, { type: 'image/png' }) });
      },
      () => {
        if (!cancelled) setFailed(true);
      },
    );
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `content` resume `games`
  }, [content, username, attempt]);

  // Só aparece onde o aparelho aceita compartilhar um arquivo (em geral, no celular).
  const canShare = image !== null && typeof navigator.canShare === 'function' && navigator.canShare({ files: [image.file] });

  return (
    <div className={styles.step}>
      {failed ? (
        <>
          <Banner variant="error" title={t.drawError} />
          <Button variant="outline" onClick={() => { setFailed(false); setAttempt((value) => value + 1); }}>
            {t.retry}
          </Button>
        </>
      ) : image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className={styles.preview} src={image.url} alt={t.imageAlt(games.slice(0, topSize(games.length)).map((game) => game.name))} />
      ) : (
        <p className={styles.hint} role="status">
          {t.drawing}
        </p>
      )}

      <div className={styles.footer}>
        {canShare ? (
          // Fechar a folha de compartilhamento sem escolher nada não é erro.
          <Button onClick={() => navigator.share({ files: [image.file] }).catch(() => {})}>{t.share}</Button>
        ) : null}
        {image ? (
          <ButtonLink href={image.url} download={FILE_NAME} variant={canShare ? 'secondary' : 'primary'}>
            {t.download}
          </ButtonLink>
        ) : null}
        <Button variant="ghost" onClick={onAdjust}>
          {t.adjust}
        </Button>
        <Button variant="ghost" onClick={onEditGames}>
          {t.editGames}
        </Button>
      </div>
    </div>
  );
}
