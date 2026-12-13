'use client';

import { useCallback, useState, type FormEvent, type MouseEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Button, SearchDropdown, SearchField, SearchSection } from 'nogasds';
import { cleanQuery, SEARCH_MIN_LETTERS, searchPath } from '@/lib/search/limits';
import { searchMessages as t } from '@/lib/search/messages';
import { GameList, PersonRow } from './SearchRows';
import { useSearch, useOpenGame, type SearchState } from './use-search';
import styles from './search.module.css';

function statusFor(state: SearchState, text: string) {
  if (text.length < SEARCH_MIN_LETTERS) return t.minLetters;
  if (state.kind === 'loading') return t.searching;
  if (state.kind === 'error') return t.failed;
  if (state.kind === 'done' && state.people.people.length === 0 && state.games?.games.length === 0) return `${t.nothingFor(text)}. ${t.nothingHint}`;
  return undefined;
}

/** Campo da barra superior (desktop): prévia em lista suspensa enquanto digita; Enter abre `/buscar`. */
export function SearchBox({ initialQuery = '' }: { initialQuery?: string }) {
  const router = useRouter();
  const [value, setValue] = useState(initialQuery);
  const [seen, setSeen] = useState(initialQuery);
  const [open, setOpen] = useState(false);
  // O endereço mudou (voltar, outra busca): o campo acompanha.
  if (initialQuery !== seen) {
    setSeen(initialQuery);
    setValue(initialQuery);
  }
  const close = useCallback(() => setOpen(false), []);
  const text = cleanQuery(value);
  const shown = open && text !== '';
  const state = useSearch(text, 'preview', shown);
  const game = useOpenGame(close);

  const seeAll = () => {
    close();
    router.push(searchPath(text));
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (text.length >= SEARCH_MIN_LETTERS) seeAll();
    else setOpen(true);
  };
  // Escolher um resultado (qualquer link da lista) fecha a prévia.
  const closeOnLink = (event: MouseEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest('a')) close();
  };

  const people = state.kind === 'done' ? state.people.people : [];
  const games = state.kind === 'done' ? state.games : undefined;

  return (
    <form role="search" onSubmit={submit}>
      <SearchDropdown
        open={shown}
        onClose={close}
        onClick={closeOnLink}
        label={t.preview}
        status={game.failed ? t.openFailed : statusFor(state, text)}
        footer={
          text.length >= SEARCH_MIN_LETTERS ? (
            <Button variant="ghost" size="sm" onClick={seeAll}>
              {t.seeAll}
            </Button>
          ) : undefined
        }
        field={
          <SearchField
            label={t.field}
            placeholder={t.field}
            value={value}
            maxLength={100}
            autoComplete="off"
            enterKeyHint="search"
            onFocus={() => setOpen(true)}
            onClick={() => setOpen(true)}
            onChange={(event) => {
              setValue(event.target.value);
              setOpen(true);
            }}
            onClear={() => setValue('')}
            clearLabel={t.clear}
          />
        }
      >
        {people.length > 0 ? (
          <SearchSection title={t.people}>
            {people.map((person) => (
              <PersonRow key={person.id} person={person} />
            ))}
          </SearchSection>
        ) : null}
        {games === null ? (
          <SearchSection title={t.games}>
            <p className={styles.muted}>{t.gamesUnavailable}</p>
          </SearchSection>
        ) : games && games.games.length > 0 ? (
          <SearchSection title={t.games}>
            <GameList games={games.games} opening={game.opening} onOpen={game.open} />
          </SearchSection>
        ) : null}
      </SearchDropdown>
    </form>
  );
}
