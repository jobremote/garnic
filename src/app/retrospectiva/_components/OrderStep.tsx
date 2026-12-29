'use client';

import { Fragment, useEffect, useRef, useState } from 'react';
import { Banner, Button, CoverChoice, RankingItem } from 'nogasds';
import { attachTouchDrag, dropIndexAt } from '@/app/perfil/_components/touch-drag';
import { retroMessages as t } from '@/lib/retro/messages';
import { applyDuel, duelPairs, moveTo, TOP_SIZE, type RetroGame } from '@/lib/retro/rules';
import { saveRankingAction } from '../actions';
import styles from '../retro.module.css';

const stars = (rating: number) => '★'.repeat(rating) + '☆'.repeat(5 - rating);

export function OrderStep({ games, initialOrder, onConfirm }: { games: RetroGame[]; initialOrder: string[]; onConfirm: (ids: string[]) => void }) {
  const [order, setOrder] = useState(initialOrder);
  const [duel, setDuel] = useState<{ pairs: [string, string][]; index: number } | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const byId = new Map(games.map((game) => [game.entryId, game]));
  const top = Math.min(TOP_SIZE, games.length);

  // Arrastar com o dedo (segurar um instante), o mesmo mecanismo do Game Shelf.
  useEffect(() => {
    if (!container.current || duel) return;
    return attachTouchDrag({
      container: container.current,
      cardSelector: '[data-entry-id]',
      onStart: (entryId) => setDragging(entryId),
      onOver: () => {},
      onDrop: (entryId, _from, _to, index) => setOrder((ids) => moveTo(ids, entryId, index)),
      onEnd: () => setDragging(null),
    });
  }, [duel]);

  if (duel) {
    const pair = duel.pairs[duel.index];
    const next = () => setDuel(duel.index + 1 < duel.pairs.length ? { ...duel, index: duel.index + 1 } : null);
    return (
      <div className={styles.step}>
        <p className={styles.overline}>{t.duelStep(duel.index + 1, duel.pairs.length)}</p>
        <div className={styles.intro}>
          <h2 className={styles.heading}>{t.duelTitle}</h2>
          <p className={styles.lead}>{t.duelText(byId.get(pair[0])?.rating ?? 0)}</p>
        </div>
        <div className={styles.duel}>
          {pair.map((id, side) => (
            <CoverChoice
              key={id}
              title={byId.get(id)?.name ?? ''}
              src={byId.get(id)?.coverUrl}
              onClick={() => {
                setOrder((ids) => applyDuel(ids, id, pair[1 - side]));
                next();
              }}
            />
          ))}
        </div>
        <div className={styles.footer}>
          <Button variant="ghost" onClick={next}>
            {t.duelSkip}
          </Button>
        </div>
      </div>
    );
  }

  const confirm = async () => {
    setPending(true);
    setError(false);
    const ok = await saveRankingAction(order).catch(() => false);
    setPending(false);
    if (ok) onConfirm(order);
    else setError(true);
  };

  const best = Math.max(...games.map((game) => game.rating ?? 0));
  const tied = games.filter((game) => game.rating === best).length;
  const pairs = duelPairs(order, games);

  return (
    <div className={styles.step}>
      <div className={styles.intro}>
        <h2 className={styles.heading}>{t.orderTitle(top)}</h2>
        <p className={styles.lead}>
          {tied > 1 ? t.orderTie(tied, best) : ''}
          {t.orderText}
        </p>
      </div>

      <div ref={container}>
        <ol className={styles.ranking} data-column="ranking">
          {order.map((id, index) => {
            const game = byId.get(id) as RetroGame;
            return (
              <Fragment key={id}>
                {index === TOP_SIZE ? (
                  <li className={styles.cut} role="presentation">
                    {t.outOfTop(TOP_SIZE)}
                  </li>
                ) : null}
                <RankingItem
                  position={index + 1}
                  title={game.name}
                  detail={stars(game.rating ?? 0)}
                  src={game.coverUrl}
                  dragging={dragging === id}
                  data-entry-id={id}
                  data-from="ranking"
                  onMoveUp={index > 0 ? () => setOrder((ids) => moveTo(ids, id, index - 1)) : undefined}
                  onMoveDown={index < order.length - 1 ? () => setOrder((ids) => moveTo(ids, id, index + 1)) : undefined}
                  draggable
                  onDragStart={(event) => {
                    event.dataTransfer.setData('text/plain', id);
                    event.dataTransfer.effectAllowed = 'move';
                    setDragging(id);
                  }}
                  onDragEnd={() => setDragging(null)}
                  onDragOver={(event) => {
                    if (dragging) event.preventDefault();
                  }}
                  onDrop={(event) => {
                    event.preventDefault();
                    if (!dragging) return;
                    const target = dropIndexAt(event.currentTarget.parentElement, event.clientY, dragging);
                    setOrder((ids) => moveTo(ids, dragging, target));
                    setDragging(null);
                  }}
                />
              </Fragment>
            );
          })}
        </ol>
      </div>

      {error ? <Banner variant="error" title={t.unavailable} /> : null}

      <div className={styles.footer}>
        {pairs.length > 0 ? (
          <Button variant="outline" onClick={() => setDuel({ pairs, index: 0 })} disabled={pending}>
            {t.duel}
          </Button>
        ) : null}
        <Button onClick={confirm} disabled={pending}>
          {t.confirmOrder}
        </Button>
      </div>
    </div>
  );
}
