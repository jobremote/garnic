'use client';

import { useState } from 'react';
import { Banner, Button, Rating, Tag, TextField } from 'nogasds';
import { MONTHS, retroMessages as t } from '@/lib/retro/messages';
import { MAX_HOURS, type RetroGame } from '@/lib/retro/rules';
import { excludeFromRetroAction, saveRetroDetailAction } from '../actions';
import styles from '../retro.module.css';

/** Um jogo por vez: mês de 2026 e nota obrigatórios, horas opcionais. */
export function DetailStep({
  game,
  current,
  total,
  lastMonth,
  onSaved,
  onExcluded,
  onLater,
}: {
  game: RetroGame;
  current: number;
  total: number;
  lastMonth: number;
  onSaved: (game: RetroGame) => void;
  onExcluded: () => void;
  onLater: () => void;
}) {
  const [month, setMonth] = useState<number | 'other' | null>(game.month);
  const [rating, setRating] = useState(game.rating ?? 0);
  const [hours, setHours] = useState(game.hours === null ? '' : String(game.hours));
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const parsedHours = hours.trim() === '' ? null : Number(hours);
  const hoursValid = parsedHours === null || (Number.isInteger(parsedHours) && parsedHours >= 1 && parsedHours <= MAX_HOURS);
  const out = month === 'other';
  const status = game.month === null && game.rating === null ? t.missingBoth : game.month === null ? t.missingDate : game.rating === null ? t.missingRating : t.complete;

  const save = async () => {
    setPending(true);
    setError(null);
    const response = await saveRetroDetailAction(game.entryId, { month, rating, hours: parsedHours }).catch(() => null);
    setPending(false);
    if (!response) setError(t.unavailable);
    else if (response.ok) onSaved(response.game);
    else setError(t.detailError[response.error]);
  };

  const leaveOut = async () => {
    setPending(true);
    setError(null);
    const ok = await excludeFromRetroAction(game.entryId).catch(() => false);
    setPending(false);
    if (ok) onExcluded();
    else setError(t.unavailable);
  };

  return (
    <div className={styles.step}>
      <div className={styles.field}>
        <p className={styles.overline}>{t.step(current, total)}</p>
        <progress className={styles.progress} max={total} value={current} aria-label={t.step(current, total)} />
      </div>

      <div className={styles.game}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {game.coverUrl ? <img className={styles.gameCover} src={game.coverUrl} alt="" /> : <span className={styles.gameCover} />}
        <div>
          <h2 className={styles.heading}>{game.name}</h2>
          <p className={styles.hint}>{status}</p>
        </div>
      </div>

      <fieldset className={styles.fieldset}>
        <legend className={styles.label}>{t.when}</legend>
        <div className={styles.months}>
          {MONTHS.map((label, index) => (
            <Tag key={label} selected={month === index + 1} disabled={index + 1 > lastMonth} onClick={() => setMonth(index + 1)}>
              {label}
            </Tag>
          ))}
          <Tag selected={out} onClick={() => setMonth('other')}>
            {t.notThisYear}
          </Tag>
        </div>
      </fieldset>

      {out ? (
        <Banner title={t.outTitle}>{t.outText}</Banner>
      ) : (
        <>
          <div className={styles.field}>
            <span className={styles.label}>{t.rating}</span>
            <Rating label={t.rating} value={rating} onChange={setRating} />
          </div>
          <TextField
            label={t.hours}
            inputMode="numeric"
            autoComplete="off"
            value={hours}
            onChange={(event) => setHours(event.target.value)}
            helpText={t.hoursHelp}
            error={hoursValid ? undefined : t.detailError['invalid-hours']}
          />
        </>
      )}

      {error ? <Banner variant="error" title={error} /> : null}

      <div className={styles.footer}>
        {out ? (
          <Button onClick={leaveOut} disabled={pending}>
            {t.outAction}
          </Button>
        ) : (
          <Button onClick={save} disabled={pending || month === null || rating === 0 || !hoursValid}>
            {current === total ? t.finish : t.saveNext}
          </Button>
        )}
        <Button variant="ghost" onClick={onLater} disabled={pending}>
          {t.later}
        </Button>
      </div>
    </div>
  );
}
