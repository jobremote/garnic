'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { SEARCH_MIN_LETTERS } from '@/lib/search/limits';
import { openGameAction, searchAction, type SearchResult } from '../actions';

export type SearchState = { kind: 'idle' } | { kind: 'loading' } | { kind: 'error' } | ({ kind: 'done' } & Omit<Extract<SearchResult, { ok: true }>, 'ok'>);

/**
 * Busca conforme a pessoa digita: espera 250 ms depois da última tecla e ignora respostas atrasadas. Texto curto ou
 * `enabled` falso: `idle`. Enquanto a resposta do texto atual não chega: `loading`.
 */
export function useSearch(text: string, size: 'preview' | 'page', enabled = true): SearchState {
  const [answer, setAnswer] = useState<{ text: string; state: SearchState } | null>(null);
  const latest = useRef(0);
  const active = enabled && text.length >= SEARCH_MIN_LETTERS;

  useEffect(() => {
    if (!active) return;
    const id = ++latest.current;
    const timer = setTimeout(async () => {
      const response = await searchAction(text, size).catch(() => ({ ok: false }) as const);
      if (id !== latest.current) return;
      setAnswer({ text, state: response.ok ? { kind: 'done', people: response.people, games: response.games } : { kind: 'error' } });
    }, 250);
    return () => clearTimeout(timer);
  }, [active, text, size]);

  if (!active) return { kind: 'idle' };
  return answer && answer.text === text ? answer.state : { kind: 'loading' };
}

/** Clique num jogo que ainda não está no Garnic: guarda no servidor e abre a página. */
export function useOpenGame(onOpen?: () => void) {
  const router = useRouter();
  const [opening, setOpening] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);

  const open = useCallback(
    async (igdbId: number) => {
      if (opening !== null) return;
      setOpening(igdbId);
      setFailed(false);
      const result = await openGameAction(igdbId).catch(() => ({ ok: false }) as const);
      setOpening(null);
      if (!result.ok) {
        setFailed(true);
        return;
      }
      onOpen?.();
      router.push(result.href);
    },
    [opening, onOpen, router],
  );

  return { open, opening, failed };
}
