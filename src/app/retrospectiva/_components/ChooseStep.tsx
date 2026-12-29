'use client';

import { useEffect, useRef, useState } from 'react';
import { Badge, Banner, Button, ResultItem, SearchField } from 'nogasds';
import { searchGamesAction, type GameResult } from '@/app/perfil/shelf-actions';
import { retroMessages as t } from '@/lib/retro/messages';
import type { RetroGame } from '@/lib/retro/rules';
import { shelfMessages } from '@/lib/shelf/messages';
import { excludeFromRetroAction, pickRetroGameAction } from '../actions';
import styles from '../retro.module.css';

type SearchState = { kind: 'loading' } | { kind: 'done'; results: GameResult[] } | { kind: 'error'; error: 'not-configured' | 'unavailable' };

export function ChooseStep({
  title,
  games,
  onAdd,
  onRemove,
  onContinue,
  onLater,
}: {
  title: string;
  games: RetroGame[];
  onAdd: (game: RetroGame) => void;
  onRemove: (entryId: string) => void;
  onContinue: () => void;
  onLater: () => void;
}) {
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState<SearchState>({ kind: 'loading' });
  const [busy, setBusy] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const latest = useRef(0);
  const text = query.trim();

  // Mesma espera do cadastro rápido: 250 ms depois da última tecla, ignorando respostas de buscas antigas.
  useEffect(() => {
    if (text.length < 2) return;
    const id = ++latest.current;
    const timer = setTimeout(async () => {
      setSearch({ kind: 'loading' });
      const response = await searchGamesAction(text);
      if (id !== latest.current) return;
      setSearch(response.ok ? { kind: 'done', results: response.results } : { kind: 'error', error: response.error });
    }, 250);
    return () => clearTimeout(timer);
  }, [text]);

  const add = async (result: GameResult) => {
    setBusy(result.igdbId);
    setNotice(null);
    const response = await pickRetroGameAction(result.igdbId).catch(() => ({ ok: false as const, error: 'unavailable' as const }));
    setBusy(null);
    if (response.ok) onAdd(response.game);
    else setNotice(response.error === 'other-year' ? t.otherYear(response.year) : t.unavailable);
  };

  const remove = async (entryId: string) => {
    setNotice(null);
    if (await excludeFromRetroAction(entryId).catch(() => false)) onRemove(entryId);
    else setNotice(t.unavailable);
  };

  const listed = new Set(games.map((game) => game.igdbId));

  return (
    <div className={styles.step}>
      <div className={styles.intro}>
        <h2 className={styles.heading}>{title}</h2>
        <p className={styles.lead}>{t.chooseText}</p>
      </div>

      <div className={styles.field}>
        <SearchField
          label={t.searchLabel}
          placeholder={t.searchPlaceholder}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onClear={() => setQuery('')}
          autoComplete="off"
        />
        <p className={styles.hint}>{t.chooseHint}</p>
      </div>

      {notice ? <Banner variant="error" title={notice} /> : null}

      {text.length < 2 ? null : search.kind === 'loading' ? (
        <p className={styles.hint} role="status">
          {shelfMessages.searching}
        </p>
      ) : search.kind === 'error' ? (
        <Banner variant="error" title={search.error === 'not-configured' ? shelfMessages.notConfigured : shelfMessages.unavailable} />
      ) : search.results.length === 0 ? (
        <Banner title={shelfMessages.noResultsTitle}>{shelfMessages.noResultsText}</Banner>
      ) : (
        <ul className={styles.results}>
          {search.results.map((result) => (
            <ResultItem
              key={result.igdbId}
              title={result.name}
              detail={result.detail}
              thumbnail={result.coverUrl}
              action={
                listed.has(result.igdbId) ? (
                  <Badge tone="success">{t.added}</Badge>
                ) : (
                  <Button variant="outline" size="sm" disabled={busy !== null} onClick={() => add(result)} aria-label={`${t.add}: ${result.name}`}>
                    {busy === result.igdbId ? t.adding : t.add}
                  </Button>
                )
              }
            />
          ))}
        </ul>
      )}

      {games.length === 0 ? (
        <Banner title={t.emptyTitle}>{t.emptyText}</Banner>
      ) : (
        <section className={styles.field} aria-label={t.inList(games.length)}>
          <p className={styles.count}>{t.inList(games.length)}</p>
          <ul className={styles.grid}>
            {games.map((game) => (
              <li key={game.entryId} className={styles.gridItem}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {game.coverUrl ? <img className={styles.cover} src={game.coverUrl} alt="" /> : <span className={styles.cover} />}
                <span className={styles.gridName} title={game.name}>
                  {game.name}
                </span>
                <button type="button" className={styles.remove} onClick={() => remove(game.entryId)} aria-label={`${t.remove}: ${game.name}`}>
                  {t.remove}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className={styles.footer}>
        <Button onClick={onContinue} disabled={games.length === 0 || busy !== null}>
          {t.continueWith(games.length)}
        </Button>
        <Button variant="ghost" onClick={onLater}>
          {t.later}
        </Button>
      </div>
    </div>
  );
}
