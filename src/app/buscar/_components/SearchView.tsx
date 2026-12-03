'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Button, SearchField, SearchSection } from 'nogasds';
import type { GameMatch } from '@/lib/search/games';
import { cleanQuery, SEARCH_MIN_LETTERS, searchPath } from '@/lib/search/limits';
import { searchMessages as t } from '@/lib/search/messages';
import { moreGamesAction, morePeopleAction, type PersonResult } from '../actions';
import { GameList, PersonRow } from './SearchRows';
import { useOpenGame, useSearch } from './use-search';
import styles from './search.module.css';

/** Itens de uma seção mais o "Ver mais". */
function useMore<T>(first: T[], firstNext: number | null, keyOf: (item: T) => string | number, load: (offset: number) => Promise<{ items: T[]; next: number | null } | null>) {
  const [extra, setExtra] = useState<T[]>([]);
  const [next, setNext] = useState(firstNext);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const more = async () => {
    if (next === null || loading) return;
    setLoading(true);
    setFailed(false);
    const page = await load(next).catch(() => null);
    setLoading(false);
    if (!page) {
      setFailed(true);
      return;
    }
    setExtra((current) => [...current, ...page.items]);
    setNext(page.next);
  };
  const seen = new Set(first.map(keyOf));
  const items = [...first, ...extra.filter((item) => !seen.has(keyOf(item)) && Boolean(seen.add(keyOf(item))))];
  return { items, next, loading, failed, more };
}

function MoreFooter({ state, label }: { state: { next: number | null; loading: boolean; failed: boolean; more: () => void }; label: string }) {
  if (state.next === null) return null;
  return (
    <div className={styles.more}>
      <Button variant="outline" size="sm" onClick={state.more} disabled={state.loading}>
        {state.loading ? t.loadingMore : label}
      </Button>
      {state.failed ? (
        <p role="alert" className={styles.error}>
          {t.failed}
        </p>
      ) : null}
    </div>
  );
}

function People({ query, first, next }: { query: string; first: PersonResult[]; next: number | null }) {
  const list = useMore(first, next, (person) => person.id, async (offset) => {
    const page = await morePeopleAction(query, offset);
    return page.ok ? { items: page.people, next: page.next } : null;
  });
  return (
    <SearchSection className={styles.card} title={t.people} footer={list.next === null ? undefined : <MoreFooter state={list} label={t.morePeople} />}>
      {list.items.map((person) => (
        <PersonRow key={person.id} person={person} />
      ))}
    </SearchSection>
  );
}

function Games({ query, first, next }: { query: string; first: GameMatch[]; next: number | null }) {
  const list = useMore(first, next, (game) => game.igdbId, async (offset) => {
    const page = await moreGamesAction(query, offset);
    return page.ok ? { items: page.games, next: page.next } : null;
  });
  const game = useOpenGame();
  return (
    <SearchSection className={styles.card} title={t.games} footer={list.next === null ? undefined : <MoreFooter state={list} label={t.moreGames} />}>
      {game.failed ? (
        <p role="alert" className={styles.error}>
          {t.openFailed}
        </p>
      ) : null}
      <GameList games={list.items} opening={game.opening} onOpen={game.open} />
    </SearchSection>
  );
}

function Results({ query }: { query: string }) {
  const state = useSearch(query, 'page');
  if (state.kind === 'idle') return <p className={styles.muted}>{t.minLetters}</p>;
  if (state.kind === 'loading') {
    return (
      <p className={styles.muted} role="status">
        {t.searching}
      </p>
    );
  }
  if (state.kind === 'error') {
    return (
      <p className={styles.error} role="alert">
        {t.failed}
      </p>
    );
  }
  const { people, games } = state;
  if (people.people.length === 0 && games?.games.length === 0) {
    return (
      <div className={styles.card} role="status">
        <p className={styles.nothing}>{t.nothingFor(query)}</p>
        <p className={styles.muted}>{t.nothingHint}</p>
      </div>
    );
  }
  return (
    <>
      {people.people.length > 0 ? <People query={query} first={people.people} next={people.next} /> : null}
      {games === null ? (
        <SearchSection className={styles.card} title={t.games}>
          <p className={styles.muted}>{t.gamesUnavailable}</p>
        </SearchSection>
      ) : games.games.length > 0 ? (
        <Games query={query} first={games.games} next={games.next} />
      ) : null}
    </>
  );
}

/**
 * Conteúdo de `/buscar`. No desktop quem digita é o campo da barra superior; no celular, o campo desta página, que
 * mostra os resultados conforme a pessoa digita e guarda o texto no endereço.
 */
export function SearchView({ query }: { query: string }) {
  const [value, setValue] = useState(query);
  const [seen, setSeen] = useState(query);
  // Nova busca pelo endereço (barra superior, voltar). O texto que o próprio campo gravou não apaga o que está sendo digitado.
  if (query !== seen) {
    setSeen(query);
    if (query !== cleanQuery(value)) setValue(query);
  }
  const text = cleanQuery(value);
  const input = useRef<HTMLInputElement>(null);
  const arrivedEmpty = useRef(query === '');

  // Chegando pela aba Buscar (sem texto), o campo já fica em foco no celular.
  useEffect(() => {
    if (arrivedEmpty.current && window.matchMedia?.('(max-width: 640px)').matches) input.current?.focus();
  }, []);

  const change = (next: string) => {
    setValue(next);
    const clean = cleanQuery(next);
    window.history.replaceState(null, '', clean ? searchPath(clean) : '/buscar');
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    input.current?.blur(); // fecha o teclado do celular
  };
  const valid = text.length >= SEARCH_MIN_LETTERS;

  return (
    <>
      <h1 className={styles.title}>{valid ? t.resultsFor(text) : t.title}</h1>
      <form role="search" className={styles.pageField} onSubmit={submit}>
        <p className={styles.fieldLabel} aria-hidden="true">
          {t.field}
        </p>
        <SearchField
          ref={input}
          label={t.field}
          placeholder={t.field}
          value={value}
          maxLength={100}
          autoComplete="off"
          enterKeyHint="search"
          onChange={(event) => change(event.target.value)}
          onClear={() => change('')}
          clearLabel={t.clear}
        />
      </form>
      <Results key={text} query={text} />
    </>
  );
}
